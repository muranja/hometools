import { initViewer, updateViewer, resetCamera } from './viewer.js';

// Feedstock specs matching sizing_calculator.py and BLOG.md details
const FEEDSTOCK_PROFILES = {
    food_waste: {
        name: "Food Waste (Kitchen Scraps)",
        totalSolidsFraction: 0.20,
        volatileSolidsFraction: 0.85,
        specificBiogasRate: 0.65  // m3/kg VS
    },
    banana_fruit_waste: {
        name: "Banana / Fruit Waste (High C:N)",
        totalSolidsFraction: 0.16,
        volatileSolidsFraction: 0.90,
        specificBiogasRate: 0.70  // Highly digestible organic sugars
    },
    cow_manure: {
        name: "Cow Manure (Dairy/Beef)",
        totalSolidsFraction: 0.12,
        volatileSolidsFraction: 0.80,
        specificBiogasRate: 0.30
    },
    poultry_manure: {
        name: "Poultry Manure",
        totalSolidsFraction: 0.25,
        volatileSolidsFraction: 0.75,
        specificBiogasRate: 0.45
    },
    pig_manure: {
        name: "Pig Manure",
        totalSolidsFraction: 0.08,
        volatileSolidsFraction: 0.78,
        specificBiogasRate: 0.35
    }
};

// Application State Store
const state = {
    feedstockKey: "food_waste",
    cookingTimeHrs: 1.0,
    dailyWasteKg: 1.8,
    waterRatio: 1.0,
    temperatureC: 25,
    headspaceFraction: 0.25,
    methaneFraction: 0.60
};

// Initialize Application once DOM loads
document.addEventListener('DOMContentLoaded', () => {
    // 1. Setup 3D Viewer Canvas
    initViewer('canvas-container');

    // 2. Bind Slider/Select Event Listeners
    setupInputBindings();

    // 3. Bind Tab Navigation Toggles
    setupTabBindings();

    // 4. Bind HUD Actions
    const btnReset = document.getElementById('btn-reset-view');
    if (btnReset) {
        btnReset.addEventListener('click', resetCamera);
    }

    // 5. Initial Run
    calculateSizing(true); // Flag to compute initial waste mass from target hours
});

function setupInputBindings() {
    // Dropdown feedstock selector
    const feedstockEl = document.getElementById('feedstock');
    if (feedstockEl) {
        feedstockEl.addEventListener('change', (e) => {
            state.feedstockKey = e.target.value;
            // Recompute waste mass for target hours based on new profile yield
            recomputeWasteFromHours();
            calculateSizing();
        });
    }

    // Cooking time changes (drives waste mass)
    const cookingTimeEl = document.getElementById('cooking-time');
    if (cookingTimeEl) {
        cookingTimeEl.addEventListener('input', (e) => {
            state.cookingTimeHrs = parseFloat(e.target.value);
            document.getElementById('cooking-time-val').innerText = state.cookingTimeHrs.toFixed(1);
            
            recomputeWasteFromHours();
            calculateSizing();
        });
    }

    // Daily waste mass changes (drives cooking time)
    const wasteMassEl = document.getElementById('waste-mass');
    if (wasteMassEl) {
        wasteMassEl.addEventListener('input', (e) => {
            state.dailyWasteKg = parseFloat(e.target.value);
            document.getElementById('waste-mass-val').innerText = state.dailyWasteKg.toFixed(1);
            
            recomputeHoursFromWaste();
            calculateSizing();
        });
    }

    // Standard sliders
    const otherSliders = [
        { id: 'water-ratio', key: 'waterRatio', displayId: 'water-ratio-val' },
        { id: 'temperature', key: 'temperatureC', displayId: 'temperature-val' },
        { id: 'headspace-fraction', key: 'headspaceFraction', displayId: 'headspace-fraction-val', percent: true }
    ];

    otherSliders.forEach(slider => {
        const el = document.getElementById(slider.id);
        if (!el) return;

        el.addEventListener('input', (e) => {
            const val = parseFloat(e.target.value);
            if (slider.percent) {
                state[slider.key] = val / 100.0;
            } else {
                state[slider.key] = val;
            }

            const label = document.getElementById(slider.displayId);
            if (label) {
                label.innerText = val;
            }

            calculateSizing();
        });
    });
}

function recomputeWasteFromHours() {
    const profile = FEEDSTOCK_PROFILES[state.feedstockKey];
    const specificYieldLPerKg = profile.totalSolidsFraction * profile.volatileSolidsFraction * profile.specificBiogasRate * 1000.0;
    
    // Daily biogas target = hours * 200 Liters
    const targetGasL = state.cookingTimeHrs * 200.0;
    state.dailyWasteKg = targetGasL / specificYieldLPerKg;

    // Update waste slider visual bounds & display
    const wasteEl = document.getElementById('waste-mass');
    if (wasteEl) {
        wasteEl.value = state.dailyWasteKg.toFixed(1);
        document.getElementById('waste-mass-val').innerText = state.dailyWasteKg.toFixed(1);
    }
}

function recomputeHoursFromWaste() {
    const profile = FEEDSTOCK_PROFILES[state.feedstockKey];
    const specificYieldLPerKg = profile.totalSolidsFraction * profile.volatileSolidsFraction * profile.specificBiogasRate * 1000.0;
    
    const yieldGasL = state.dailyWasteKg * specificYieldLPerKg;
    // Cooking hours = total biogas / 200 L per hour (snapped to nearest 0.1 hr)
    state.cookingTimeHrs = Math.max(0.5, Math.min(3.0, yieldGasL / 200.0));

    // Update cooking time slider visual bounds & display
    const cookingEl = document.getElementById('cooking-time');
    if (cookingEl) {
        cookingEl.value = state.cookingTimeHrs.toFixed(1);
        document.getElementById('cooking-time-val').innerText = state.cookingTimeHrs.toFixed(1);
    }
}

function setupTabBindings() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanels.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            const targetPanel = document.getElementById(targetId);
            if (targetPanel) {
                targetPanel.classList.add('active');
            }
        });
    });
}

function calculateSizing(initSetup = false) {
    const profile = FEEDSTOCK_PROFILES[state.feedstockKey];

    if (initSetup) {
        recomputeWasteFromHours();
    }
    
    // 1. Daily Inflow volume Q (L/day)
    const waterVolumeL = state.dailyWasteKg * state.waterRatio;
    const slurryFlowLDay = state.dailyWasteKg + waterVolumeL;

    // 2. Slurry Total Solids (TS) content percent
    const totalSolidsAddedKg = state.dailyWasteKg * profile.totalSolidsFraction;
    const slurryTsPercent = (totalSolidsAddedKg / slurryFlowLDay) * 100.0;

    // 3. Temperature-based Hydraulic Retention Time (HRT)
    let hrtDays = 30;
    if (state.temperatureC < 15) {
        hrtDays = 90;
    } else if (state.temperatureC < 20) {
        hrtDays = 60;
    } else if (state.temperatureC < 25) {
        hrtDays = 40;
    } else if (state.temperatureC < 30) {
        hrtDays = 30;
    } else if (state.temperatureC < 45) {
        hrtDays = 20;
    } else {
        hrtDays = 15;
    }

    // 4. Digester Volumes
    const activeVolumeL = slurryFlowLDay * hrtDays;
    const totalVolumeL = activeVolumeL / (1.0 - state.headspaceFraction);

    // 5. Organic Loading Rate (OLR) in kg VS / (m^3 * day)
    const activeVolumeM3 = activeVolumeL / 1000.0;
    const volatileSolidsAddedKg = totalSolidsAddedKg * profile.volatileSolidsFraction;
    const olr = activeVolumeM3 > 0 ? (volatileSolidsAddedKg / activeVolumeM3) : 0.0;

    // 6. Yields
    const biogasM3Day = volatileSolidsAddedKg * profile.specificBiogasRate;
    const biogasYieldLDay = biogasM3Day * 1000.0;
    const methaneYieldLDay = biogasYieldLDay * state.methaneFraction;
    const energyKwhDay = (methaneYieldLDay / 1000.0) * 9.94; // 9.94 kWh/m3 CH4

    // 7. Sizing Jerrycans
    const cans50 = Math.ceil(totalVolumeL / 50.0);
    const cans20 = Math.ceil(totalVolumeL / 20.0);

    // 8. Render UI output texts
    document.getElementById('active-volume').innerText = activeVolumeL.toFixed(1);
    document.getElementById('total-volume').innerText = totalVolumeL.toFixed(1);
    document.getElementById('slurry-inflow').innerText = slurryFlowLDay.toFixed(1);
    document.getElementById('hrt-days').innerText = hrtDays;
    document.getElementById('ts-percent').innerText = slurryTsPercent.toFixed(1);
    document.getElementById('olr-value').innerText = olr.toFixed(3);
    document.getElementById('biogas-yield').innerText = biogasYieldLDay.toFixed(0);
    document.getElementById('energy-yield').innerText = energyKwhDay.toFixed(2);
    document.getElementById('hud-gas-vol').innerText = biogasYieldLDay.toFixed(0);

    document.getElementById('cans-50l').innerText = cans50;
    document.getElementById('cans-20l').innerText = cans20;

    // 9. Position OLR meter indicator
    const olrPercent = Math.max(0, Math.min(100, (olr / 5.0) * 100));
    document.getElementById('olr-indicator').style.left = `${olrPercent}%`;

    // 10. Process Safety/Health Alerts
    renderAlerts(olr, slurryTsPercent, state.temperatureC);

    // 11. Update 3D Viewer shapes and positioning
    updateViewer(activeVolumeL, totalVolumeL, biogasYieldLDay);
}

function renderAlerts(olr, ts, temp) {
    const alertsContainer = document.getElementById('alerts-container');
    if (!alertsContainer) return;
    
    alertsContainer.innerHTML = ''; // Reset alerts
    const alerts = [];

    // Specific Feedstock warning for Bananas/Fruit
    if (state.feedstockKey === 'banana_fruit_waste') {
        alerts.push({
            type: 'warning',
            text: `Banana/Fruit warning: Low nitrogen (C:N 35:1 to 45:1) and rapid fermentation index. Feed slowly and mix with cow manure to balance nutrients and prevent acid shock.`,
            icon: '🍌'
        });
    }

    if (temp < 20) {
        alerts.push({
            type: 'warning',
            text: `Low Temperature (${temp}°C): Methanogen growth is restricted. System requires active insulation or heating.`,
            icon: '⚠️'
        });
    }

    if (olr > 4.0) {
        alerts.push({
            type: 'danger',
            text: `CRITICAL OLR (${olr.toFixed(2)} kg VS/m³·d): Feed rate is too high. Acidification ('souring') risk is extreme. Add water or reduce feed!`,
            icon: '🚨'
        });
    } else if (olr < 1.0 && olr > 0.05) {
        alerts.push({
            type: 'warning',
            text: `Low OLR (${olr.toFixed(2)} kg VS/m³·d): The digester volume is underutilized. You can safely add more feedstock.`,
            icon: 'ℹ️'
        });
    }

    if (ts > 12.0) {
        alerts.push({
            type: 'warning',
            text: `High solids content (${ts.toFixed(1)}%): Recommended wet slurry is 6% - 10%. High viscosity can cause inlet pipe clogs.`,
            icon: '⚠️'
        });
    } else if (ts < 4.0) {
        alerts.push({
            type: 'warning',
            text: `Excess Dilution (${ts.toFixed(1)}% solids): Slurry is too watery, reducing biological density. Limit water additions.`,
            icon: '⚠️'
        });
    }

    alerts.forEach(alert => {
        const div = document.createElement('div');
        div.className = `alert-box ${alert.type}`;
        div.innerHTML = `
            <span class="alert-icon">${alert.icon}</span>
            <span class="alert-text">${alert.text}</span>
        `;
        alertsContainer.appendChild(div);
    });
}
