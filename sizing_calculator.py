#!/usr/bin/env python3
"""
Biogas Digester Sizing and Yield Calculator.
Implements calculations from the CREATIVenergie open-source models
and standard anaerobic digestion kinetics to determine optimal digester volume,
organic loading rates, gas yields, and safety margins.
"""

from typing import Dict, Any, NamedTuple, Optional
import sys

# Define a standard feedstock profile
class FeedstockProfile(NamedTuple):
    name: str
    total_solids_fraction: float  # TS as a fraction of wet weight
    volatile_solids_fraction: float  # VS as a fraction of TS
    specific_biogas_rate: float  # m^3 biogas per kg VS added


# Standard profiles from anaerobic digestion literature (e.g., EPA, CREATIVenergie)
FEEDSTOCK_PROFILES: Dict[str, FeedstockProfile] = {
    "food_waste": FeedstockProfile(
        name="Food Waste (Kitchen Scraps)",
        total_solids_fraction=0.20,
        volatile_solids_fraction=0.85,
        specific_biogas_rate=0.65,  # m^3/kg VS
    ),
    "banana_fruit_waste": FeedstockProfile(
        name="Banana / Fruit Waste (High C:N)",
        total_solids_fraction=0.16,
        volatile_solids_fraction=0.90,
        specific_biogas_rate=0.70,  # Highly digestible organic sugars
    ),
    "cow_manure": FeedstockProfile(
        name="Cow Manure (Dairy/Beef)",
        total_solids_fraction=0.12,
        volatile_solids_fraction=0.80,
        specific_biogas_rate=0.30,
    ),
    "poultry_manure": FeedstockProfile(
        name="Poultry Manure",
        total_solids_fraction=0.25,
        volatile_solids_fraction=0.75,
        specific_biogas_rate=0.45,
    ),
    "pig_manure": FeedstockProfile(
        name="Pig Manure",
        total_solids_fraction=0.08,
        volatile_solids_fraction=0.78,
        specific_biogas_rate=0.35,
    ),
}


class SizingReport(NamedTuple):
    feedstock_name: str
    daily_waste_kg: float
    water_ratio: float
    diluted_slurry_flow_l_day: float
    slurry_total_solids_percent: float
    temperature_c: float
    retention_time_days: int
    active_volume_l: float
    total_volume_l: float
    headspace_volume_l: float
    organic_loading_rate_kg_vs_m3_day: float
    biogas_yield_l_day: float
    methane_yield_l_day: float
    energy_yield_kwh_day: float
    status_warnings: list[str]


class BiogasSizingCalculator:
    """Calculates active/total volume, yields, and safety margins for a biogas digester."""

    def __init__(
        self,
        feedstock_profile: FeedstockProfile,
        daily_waste_kg: float,
        water_ratio: float = 1.0,
        temperature_c: float = 25.0,
        headspace_fraction: float = 0.25,
        methane_fraction: float = 0.60,
    ) -> None:
        """
        Initialize the sizing calculator.
        
        Args:
            feedstock_profile: Profile containing TS, VS, and biogas yield metrics.
            daily_waste_kg: Mass of feedstock added daily in kilograms.
            water_ratio: Mass ratio of water added per unit mass of feedstock.
            temperature_c: Operating temperature of the digester in Celsius.
            headspace_fraction: Safety headspace volume as a fraction of total volume.
            methane_fraction: Fraction of methane (CH4) expected in the output biogas.
        """
        self.profile = feedstock_profile
        self.daily_waste_kg = daily_waste_kg
        self.water_ratio = water_ratio
        self.temperature_c = temperature_c
        self.headspace_fraction = headspace_fraction
        self.methane_fraction = methane_fraction

    def calculate_hrt(self) -> int:
        """
        Calculate the Hydraulic Retention Time (HRT) in days based on operating temperature.
        Reflects mesophilic rates down to psychrophilic thresholds.
        """
        if self.temperature_c < 15.0:
            # Below 15C, digestion is extremely slow, typically requiring heating.
            return 90
        elif self.temperature_c < 20.0:
            return 60
        elif self.temperature_c < 25.0:
            return 40
        elif self.temperature_c < 30.0:
            return 30
        elif self.temperature_c < 45.0:
            return 20
        else:
            # Thermophilic zone (typically 45-55C)
            return 15

    def generate_report(self) -> SizingReport:
        # 1. Daily slurry inflow volume Q (L/day)
        # Standard density assumption: 1 kg water or slurry is approximately 1 Liter.
        water_volume_l = self.daily_waste_kg * self.water_ratio
        slurry_flow_l_day = self.daily_waste_kg + water_volume_l

        # 2. Slurry Total Solids (TS) content
        total_solids_added_kg = self.daily_waste_kg * self.profile.total_solids_fraction
        slurry_ts_percent = (total_solids_added_kg / slurry_flow_l_day) * 100.0

        # 3. Hydraulic Retention Time (HRT)
        hrt_days = self.calculate_hrt()

        # 4. Active volume V_d (L)
        active_volume_l = slurry_flow_l_day * hrt_days

        # 5. Total volume V_t (L)
        total_volume_l = active_volume_l / (1.0 - self.headspace_fraction)
        headspace_volume_l = total_volume_l - active_volume_l

        # 6. Organic Loading Rate (OLR) (kg VS / (m3 * day))
        # V_d in cubic meters = active_volume_l / 1000
        active_volume_m3 = active_volume_l / 1000.0
        volatile_solids_added_kg = total_solids_added_kg * self.profile.volatile_solids_fraction
        olr = volatile_solids_added_kg / active_volume_m3 if active_volume_m3 > 0 else 0.0

        # 7. Biogas and methane yields
        # Yield = kg VS * specific rate (m^3/kg VS)
        biogas_m3_day = volatile_solids_added_kg * self.profile.specific_biogas_rate
        biogas_yield_l_day = biogas_m3_day * 1000.0
        methane_yield_l_day = biogas_yield_l_day * self.methane_fraction

        # 8. Energy output
        # Methane energy density: ~35.8 MJ/m3 or ~9.94 kWh/m3
        energy_kwh_day = (methane_yield_l_day / 1000.0) * 9.94

        # 9. Warnings and Assessment Flags
        warnings: list[str] = []
        if self.profile.name == "Banana / Fruit Waste (High C:N)":
            warnings.append(
                "Notice: Banana/Fruit waste is carbon-rich (high C:N) and degrades rapidly. "
                "Feed slowly and mix with a nitrogen-rich feedstock (like manure) to prevent acidification."
            )
        if self.temperature_c < 20.0:
            warnings.append(
                f"Warning: Low temperature ({self.temperature_c}°C). "
                "Digester requires insulation or heating to prevent methanogen starvation."
            )
        if olr > 4.0:
            warnings.append(
                f"CRITICAL: Organic Loading Rate ({olr:.2f} kg VS/m³·day) is too high. "
                "High risk of VFA buildup and digester acidification ('souring'). Dilute or reduce feed."
            )
        elif olr < 1.0 and active_volume_l > 100:
            warnings.append(
                f"Notice: Low Organic Loading Rate ({olr:.2f} kg VS/m³·day). "
                "The system is underloaded and volume is underutilized."
            )

        if slurry_ts_percent > 12.0:
            warnings.append(
                f"Warning: Slurry solids ({slurry_ts_percent:.1f}%) are high. "
                "Optimal wet digestion range is 6% - 10%. Add more water to avoid pipe blockages."
            )
        elif slurry_ts_percent < 4.0:
            warnings.append(
                f"Notice: Slurry solids ({slurry_ts_percent:.1f}%) are low. "
                "High water dilution reduces actual retention efficiency."
            )

        return SizingReport(
            feedstock_name=self.profile.name,
            daily_waste_kg=self.daily_waste_kg,
            water_ratio=self.water_ratio,
            diluted_slurry_flow_l_day=slurry_flow_l_day,
            slurry_total_solids_percent=slurry_ts_percent,
            temperature_c=self.temperature_c,
            retention_time_days=hrt_days,
            active_volume_l=active_volume_l,
            total_volume_l=total_volume_l,
            headspace_volume_l=headspace_volume_l,
            organic_loading_rate_kg_vs_m3_day=olr,
            biogas_yield_l_day=biogas_yield_l_day,
            methane_yield_l_day=methane_yield_l_day,
            energy_yield_kwh_day=energy_kwh_day,
            status_warnings=warnings,
        )


def format_report_stdout(report: SizingReport) -> str:
    """Format the calculated metrics into a clean, human-readable CLI report."""
    border = "=" * 65
    sub_border = "-" * 65
    
    warn_text = ""
    if report.status_warnings:
        warn_text = "\n".join([f"[!] {w}" for w in report.status_warnings])
        warn_text = f"\nSYSTEM ALERTS & WARNINGS:\n{warn_text}\n{sub_border}"

    return f"""
{border}
BIOGAS DIGESTER SIZING & YIELD REPORT
{border}
FEEDSTOCK CONFIGURATION:
  Feedstock Type:               {report.feedstock_name}
  Daily Waste Mass:             {report.daily_waste_kg:.2f} kg/day
  Water Dilution Ratio:         {report.water_ratio:.1f}:1 (water:waste by mass)
  Daily Influent Flow:          {report.diluted_slurry_flow_l_day:.2f} L/day
  Slurry Total Solids (TS):     {report.slurry_total_solids_percent:.2f}%
{sub_border}
DIGESTER DESIGN PARAMETERS:
  Operating Temperature:        {report.temperature_c:.1f}°C
  Hydraulic Retention (HRT):    {report.retention_time_days} days
  Active Liquid Volume (Vd):    {report.active_volume_l:.2f} Liters
  Gas Headspace Safety Vol:     {report.headspace_volume_l:.2f} Liters
  Total Recommended Tank Vol:   {report.total_volume_l:.2f} Liters
  Organic Loading Rate (OLR):   {report.organic_loading_rate_kg_vs_m3_day:.3f} kg VS/(m³·day)
{sub_border}
ESTIMATED BIOGAS PERFORMANCE:
  Daily Biogas Yield:           {report.biogas_yield_l_day:.1f} Liters/day ({report.biogas_yield_l_day / 1000.0:.3f} m³/day)
  Daily Methane (CH4) Yield:    {report.methane_yield_l_day:.1f} Liters/day (at {60:.1f}% concentration)
  Estimated Energy Production:  {report.energy_yield_kwh_day:.2f} kWh/day (~{report.energy_yield_kwh_day * 3.6:.2f} MJ/day)
{sub_border}{warn_text}
RECOMMENDED HARDWARE PAIRINGS (Double-Jerrycan):
  - Digester Tank:  Use a container of at least {report.total_volume_l:.1f} L (e.g., standard 50L or 200L blue barrel).
  - Gas Storage:    For {report.biogas_yield_l_day:.1f} L/day of biogas, use a floating drum storage setup 
                    or an expandable gas collection bag of at least {report.biogas_yield_l_day * 0.75:.1f} L capacity.
{border}
"""


def main() -> None:
    # Small test CLI interface
    print("Initializing Biogas Sizing Calculator...")
    
    # Run a default calculation for 2kg of food waste at 25°C
    profile = FEEDSTOCK_PROFILES["food_waste"]
    calc = BiogasSizingCalculator(
        feedstock_profile=profile,
        daily_waste_kg=2.0,
        water_ratio=1.0,
        temperature_c=25.0
    )
    report = calc.generate_report()
    print(format_report_stdout(report))


if __name__ == "__main__":
    main()
