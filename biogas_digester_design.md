# DIY Biogas Digester: Engineering Design, Schema, and Science Guide

This document provides a comprehensive technical guide, building schema, and biological/chemical breakdown for constructing a small-scale, double-jerrycan DIY biogas digester. It incorporates sizing calculations, engineering principles, and safety guidelines based on the open-source designs from the [CREATIVenergie Biogas Digester Repository](https://github.com/creativenergie/open-source-biogas-digester) and standard anaerobic digestion models.

---

## 1. System Schema & Physical Layout

The layout below describes a **two-jerrycan system**: 
1. **Can 1 (The Digester)**: A sealed 20–50L heavy-duty HDPE jerrycan (typically blue) containing the active anaerobic slurry.
2. **Can 2 (The Floating-Drum Gas Storage)**: A nested system that holds gas at a constant pressure. It consists of an outer open tank filled with water (acting as a liquid seal) and a slightly smaller inverted inner tank that rises and falls as biogas accumulates.

```mermaid
graph TD
    %% System Nodes
    Inlet[Inlet Funnel & 2 inch PVC Pipe] -->|Feedstock Slurry| Digester[HDPE Digester Can 1: 50L]
    Digester -->|Effluent Overflow| Digestate[Outflow/Digestate Drain]
    
    %% Gas Flow
    Digester -->|Biogas Headspace| GasPort[Gas Port & Ball Valve]
    GasPort -->|Flexible Gas Tubing| Splitter{3-Way Valve}
    
    %% Gas Storage
    Splitter -->|Accumulation| Storage[Nested Gas Holder Can 2: Floating Drum]
    Splitter -->|Consumption| Burner[Gas Burner / Stove]

    %% Styling
    classDef can fill:#2b5c8f,stroke:#1a365d,stroke-width:2px,color:#fff;
    classDef pipe fill:#e2e8f0,stroke:#64748b,stroke-width:2px;
    class Digester,Storage can;
    class Inlet,Digestate pipe;
```

### Detailed Component Specifications

| Component | Specification | Function |
| :--- | :--- | :--- |
| **Digester Tank (Can 1)** | 50L Blue HDPE Jerrycan | Contains the anaerobic digestion process. |
| **Inlet Pipe** | 2" PVC Pipe (extending to 5cm from the bottom) | Feedstock input. Reaches below the liquid surface to maintain a liquid seal and prevent gas escape. |
| **Overflow Outlet** | 1.5" PVC Pipe (positioned near the top level) | Relieves pressure and expels digested slurry (effluent) when new feedstock is added. |
| **Gas Outflow Port** | 1/2" Brass Barb Fitting or Male Adapter | Screwed and sealed into the lid of Can 1 at the highest point of the headspace. |
| **Gas Storage (Can 2)** | Nested 30L inverted inside 50L open-top barrel | Floating-drum gas collector. Water-filled outer container acts as an airtight seal. |
| **Three-Way Valve** | 1/2" Brass Ball Valve | Allows selection of gas routing: Digester $\rightarrow$ Storage, Storage $\rightarrow$ Burner, or isolation. |
| **Sealants & Fittings** | Threaded bulkhead fittings, Uniseals, and marine epoxy / Teflon | Critical to ensure 100% airtight seals. |

---

## 2. The Core Science of Anaerobic Digestion

Biogas production is a biochemical process that converts complex organic compounds into methane ($CH_4$) and carbon dioxide ($CO_2$) in the absence of oxygen. The process occurs in four distinct microbial phases:

```mermaid
flowchart TD
    Phase1[1. Hydrolysis] -->|Soluble Compounds| Phase2[2. Acidogenesis]
    Phase2 -->|Volatile Fatty Acids VFAs & Alcohols| Phase3[3. Acetogenesis]
    Phase3 -->|Acetate, H₂, CO₂| Phase4[4. Methanogenesis]
    Phase4 -->|Biogas Output| Biogas[Methane 60% + CO₂ 40%]
```

### The Four Biological Stages

1. **Hydrolysis**:
   * **Mechanism**: Extracellular enzymes (cellulases, amylases, proteases, lipases) secreted by hydrolytic bacteria break down complex polymers (carbohydrates, proteins, lipids) into soluble monomers (monosaccharides, amino acids, long-chain fatty acids).
   * **Reaction Example (Cellulose Breakdown)**:
     $$(C_6H_{10}O_5)_n + nH_2O \xrightarrow{\text{Hydrolysis}} nC_6H_{12}O_6$$

2. **Acidogenesis**:
   * **Mechanism**: Acidogenic bacteria convert the soluble monomers into volatile fatty acids (VFAs) (e.g., acetic, propionic, butyric acids), alcohols, hydrogen gas ($H_2$), and carbon dioxide ($CO_2$).
   * **Reaction Example (Glucose to Ethanol)**:
     $$C_6H_{12}O_6 \xrightarrow{\text{Acidogenesis}} 2C_2H_5OH + 2CO_2$$

3. **Acetogenesis**:
   * **Mechanism**: Acetogenic bacteria convert VFAs and alcohols into acetic acid ($CH_3COOH$), hydrogen gas ($H_2$), and carbon dioxide ($CO_2$).
   * **Reaction Example (Propionate to Acetate)**:
     $$CH_3CH_2COO^- + 3H_2O \xrightarrow{\text{Acetogenesis}} CH_3COO^- + H^+ + HCO_3^- + 3H_2$$

4. **Methanogenesis**:
   * **Mechanism**: Strictly anaerobic archaea (methanogens) convert the acetate, hydrogen, and carbon dioxide into methane ($CH_4$) and water/carbon dioxide. This is the rate-limiting step and is highly sensitive to pH drops.
   * **Two Primary Pathways**:
     * *Acetoclastic methanogenesis* (70% of methane production):
       $$CH_3COOH \xrightarrow{\text{Methanogenesis}} CH_4 + CO_2$$
     * *Hydrogenotrophic methanogenesis* (30% of methane production):
       $$CO_2 + 4H_2 \xrightarrow{\text{Methanogenesis}} CH_4 + 2H_2O$$

### Key Environmental Constraints

* **C:N Ratio**: The optimal Carbon-to-Nitrogen ratio of feedstock is **20:1 to 30:1**. Too much carbon slows digestion; too much nitrogen leads to excessive ammonia buildup, which is toxic to methanogens.
* **pH Range**: Must be maintained between **6.5 and 7.5**. If the acidogenesis rate exceeds the methanogenesis rate, VFAs accumulate, dropping the pH ("sour digester"), which kills methanogens.
* **Temperature Regimes**:
  * **Mesophilic (20°C - 45°C)**: Optimal for small-scale operations (usually ~35°C). Output drops rapidly if temperature falls below 20°C.
  * **Thermophilic (45°C - 55°C)**: Higher yields but requires active heating and precise controls.

---

## 3. Engineering & Sizing Principles

Sizing a digester involves balancing input mass, solids concentration, hydraulic retention time, and temperature.

### Sizing Equations

1. **Daily Influent Slurry Inflow ($Q$ in Liters/day)**:
   $$Q = m_{\text{feed}} + m_{\text{water}}$$
   *Kitchen waste is mixed with water (typically in a 1:1 or 1:2 ratio by weight) to decrease Total Solids (TS) down to the wet digestion standard of **8% to 10%**.*

2. **Hydraulic Retention Time (HRT in days)**:
   The duration the liquid feedstock must remain in the digester to allow microbial conversion. It is temperature-dependent:
   $$\text{HRT} = \begin{cases} 
   60 \text{ to } 90 \text{ days} & T < 20^\circ\text{C} \\
   30 \text{ to } 40 \text{ days} & 20^\circ\text{C} \le T < 30^\circ\text{C} \\
   20 \text{ to } 30 \text{ days} & T \ge 30^\circ\text{C} 
   \end{cases}$$

3. **Active Digester Volume ($V_d$ in Liters)**:
   $$V_d = Q \times \text{HRT}$$

4. **Total Tank Volume ($V_t$ in Liters)**:
   To prevent foam, scum, and slurry from entering the gas line, a headspace fraction ($f_{\text{headspace}}$ of 20% to 25%) must be provided:
   $$V_t = \frac{V_d}{1 - f_{\text{headspace}}}$$

5. **Organic Loading Rate (OLR in $\text{kg VS}/(m^3 \cdot \text{day})$)**:
   Represents how much volatile organic matter is added per unit of digester volume per day.
   $$\text{OLR} = \frac{m_{\text{feed}} \times \text{TS}_{\text{fraction}} \times \text{VS}_{\text{fraction}}}{V_d / 1000}$$
   *Design Limit: OLR should be kept between **1.0 and 3.0 kg VS/($m^3 \cdot$ day)** to avoid acidification.*

6. **Biogas Yield Estimation ($G$ in Liters/day)**:
   $$G = m_{\text{feed}} \times \text{TS}_{\text{fraction}} \times \text{VS}_{\text{fraction}} \times \text{SBR} \times 1000$$
   *Where $\text{SBR}$ is the Specific Biogas Production Rate (typically 0.5 to 0.7 $m^3$/kg VS added for food waste).*

---

## 4. Operational Safety Protocol

Methane is a highly flammable gas and creates explosive mixtures when combined with air at concentrations between **5% and 15% (lower/upper explosive limits)**.

1. **Airtight Integrity**:
   Perform a pressure test before seeding the digester. Paint connections with soapy water under mild pressure; bubbles indicate leaks.
2. **Pressure Management**:
   Never block the gas outlet completely. The floating drum collector acts as a physical pressure relief valve: if gas pressure exceeds the weight/displacement of the drum, it will bubbles out harmlessly through the water jacket rather than rupturing the digester.
3. **Hydrogen Sulfide ($H_2S$) Hazards**:
   Biogas contains trace amounts of $H_2S$, which is highly toxic and corrosive. If used indoors, gas must be passed through a **biogas scrubber** (a PVC column packed with steel wool / iron oxide rust to bind sulfides).
4. **Ignition Safety**:
   Install a **flame arrestor** (fine stainless steel mesh inside the gas line) directly before the burner to prevent backfire into the gas storage vessel.

---

## 5. References

1. **CREATIVenergie Open Source Biogas Digester Github**:
   * Drawings, calculations, and Excel sizing tool: [creativenergie/open-source-biogas-digester](https://github.com/creativenergie/open-source-biogas-digester)
2. **Solar CITIES Biogas Solutions**:
   * Open-source educational designs, uniseal fittings, and cold-climate modification protocols: [solarcities.solutions](https://solarcities.solutions)
3. **US EPA Anaerobic Digestion Guide**:
   * Fundamental biochemistry, organic loading ratios, and agricultural application metrics: [epa.gov/anaerobic-digestion](https://www.epa.gov/anaerobic-digestion)
