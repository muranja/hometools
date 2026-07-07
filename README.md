# DIY Biogas Digester 3D Visualizer & Sizing Calculator

An interactive, premium dark-mode web application designed to size, model, and visualize a home-scale, double-jerrycan biogas digester. This tool links engineering sizing calculations with real-time 3D WebGL rendering, biological science, and safety reference standards.

**Live Demo**: [https://muranja.github.io/hometools/](https://muranja.github.io/hometools/)

This project is built in conjunction with the calculations and drawings found in the [CREATIVenergie Open Source Biogas Digester Repository](https://github.com/creativenergie/open-source-biogas-digester).

---

## 🚀 Key Features

*   **Interactive 3D WebGL Model**: Real-time rendering of the double-jerrycan setup (HDPE tanks, active slurry volume, 90° PVC elbow fittings, handles, and nested floating-drum gas holder).
*   **Dynamic Sizing Calculator**: Select feedstock, adjust daily waste, water dilution, operating temperature, and safety headspace to calculate required active liquid volume ($V_d$), total container volume ($V_t$), and expected biogas/energy yields.
*   **Multi-Jerrycan Home Sizing**: Input daily target cooking hours to calculate the exact number of **50-liter jerrycans** or **20-liter jerrycans** needed for household energy self-sufficiency.
*   **Visual 3D HUD Annotations**: Floating HTML labels overlaying the 3D canvas that dynamically track and anchor to the components (e.g. Inlets, Outlets, Valves) on camera rotation.
*   **AD Science Directory**: A comprehensive digest detailing the four biological digestion phases (Hydrolysis, Acidogenesis, Acetogenesis, Methanogenesis) with equations, C:N ratio parameters, and acidification warning indicators.

---

## 📂 File Structure

```
/home/vin/projects/hometools/
├── index.html                # Entry point & layout panels (Sizing, Science, Refs)
├── style.css                 # Dark-mode glassmorphic styling & 3D HUD annotations
├── app.js                    # Sizing equations, alert diagnostics, and 3D coordinate mapping
├── viewer.js                 # Three.js 3D WebGL engine & procedural mesh creation
├── sizing_calculator.py      # Independent, strictly typed Python sizing CLI script
├── biogas_digester_design.md # Engineering design specification document
├── BLOG.md                   # Blog post: "From Food Scraps to Blue Flame"
└── README.md                 # This file
```

---

## 🛠️ Quick Start (Local Setup)

To run the interactive 3D suite locally:

1.  **Start a local HTTP server** in the workspace directory:
    ```bash
    python3 -m http.server 8080 --bind 127.0.0.1
    ```
2.  **Open in your browser**:
    Navigate to [http://127.0.0.1:8080/index.html](http://127.0.0.1:8080/index.html) to interact with the full 3D visualizer.

3.  **Run the Python Sizing CLI**:
    For a terminal-based CLI analysis tool, run:
    ```bash
    python3 sizing_calculator.py
    ```

---

## 📖 Sizing Rules of Thumb for Home Use

A standard low-pressure cooking burner consumes **200 Liters of biogas per hour**. 

*   To cook for **1.0 hour/day**, you require **200 L/day** of biogas, which requires feeding about **1.8 kg/day** of food waste.
*   At $25^\circ\text{C}$ (30-day Hydraulic Retention Time), this requires an active volume ($V_d$) of **120 Liters** and a total volume ($V_t$) of **160 Liters**.
*   ** jerrycans required**:
    *   **50L Jerrycans**: **4 units** connected in parallel.
    *   **20L Jerrycans**: **8 units** connected in parallel.

*For detailed scientific analysis, feedstock composition guides, C:N ratios, and banana-fermentation kinetics, read the complete blog post: [BLOG.md](BLOG.md).*

---

## 📚 References & Drawing Packages

1.  **Primary Repository**: [creativenergie/open-source-biogas-digester](https://github.com/creativenergie/open-source-biogas-digester)
2.  **Assembly Tutorials**: Search YouTube for **"Avi Makes Stuff biogas digester"** for parts lists and drilling schematics.
3.  **Educational Biodigesters**: Consult [Solar CITIES Global Solutions](https://solarcities.solutions) for educational bucket and barrel guidelines.
4.  **Biological Guidance**: Review the [US EPA Anaerobic Digestion Resources](https://www.epa.gov/anaerobic-digestion).
