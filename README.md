# Physics Simulations

Interactive physics and numerical mechanics simulations built from scratch in vanilla HTML, CSS, and JavaScript by Jimit Pandya (MSc Physics, B.Ed).

**Live Lab:** https://jimit21.github.io/physics-simulations/  
**Full Portal:** https://jimitportal.web.app/

![Status](https://img.shields.io/badge/Simulations-7_Live-38bdf8?style=flat-square)
![Stack](https://img.shields.io/badge/Stack-HTML5_Canvas_%7C_ES6_%7C_MathJax-a855f7?style=flat-square)
![Dependencies](https://img.shields.io/badge/Physics_Libraries-Zero-22c55e?style=flat-square)

## Live Simulations

| Simulation | Domain | Key Numerical & Interactive Features | Source Visibility | Launch |
| :--- | :--- | :--- | :--- | :--- |
| **2D Structural Truss FEA** | Engineering Mechanics / CAE | Direct Stiffness Method global matrix assembly, Gaussian elimination with partial pivoting, stress heatmap, Factor of Safety, support reactions, equilibrium residual verification, 4 presets | Open source showcase (`truss-fea/truss-fea.js`) | [Launch](https://jimit21.github.io/physics-simulations/truss-fea/) |
| **Optics & Ray Tracing Lab** | Geometrical Optics | Concave and convex mirrors and lenses, real time ray tracing, Detective mystery mode, Classroom VS team mode, live NCERT derivations | Obfuscated per license | [Launch](https://jimit21.github.io/physics-simulations/optics/) |
| **Photoelectric Effect** | Quantum / Modern Physics | Four metal cathodes (Na, Zn, Cu, Pt), frequency, intensity, and voltage sliders, 4 synchronized NCERT Class 12 graphs | Obfuscated per license | [Launch](https://jimit21.github.io/physics-simulations/photoelectric/) |
| **Wave Superposition** | Wave Mechanics | Dual independent sources, constructive and destructive interference, standing waves, beats, procedural Web Audio API sound synthesis | Obfuscated per license | [Launch](https://jimit21.github.io/physics-simulations/waves/) |
| **Electric Field Visualizer** | Electrostatics | Interactive charge placement and dragging, Coulomb superposition, real time field line rendering | Obfuscated per license | [Launch](https://jimit21.github.io/physics-simulations/efield/) |
| **Projectile Motion** | 2D Kinematics | Adjustable launch speed and angle, live parabolic trajectory, analytical range, max height, and flight time calculations | Obfuscated per license | [Launch](https://jimit21.github.io/physics-simulations/projectile/) |
| **Simple Pendulum** | Oscillations / SHM | Adjustable length and gravity, period and frequency readouts, live kinetic and potential energy conservation bar | Obfuscated per license | [Launch](https://jimit21.github.io/physics-simulations/pendulum/) |

## Highlight: Open Source 2D Truss FEA Solver

The `truss-fea/` module is intentionally kept clean and readable for technical and engineering review:

* **Formulation:** 2D pin jointed bar elements transformed into global coordinates using direction cosines.
* **Assembly & Boundary Conditions:** Global stiffness matrix `K`, partitioned into free degrees of freedom for pin and roller supports.
* **Linear Solver:** Gaussian elimination with partial pivoting and singularity detection to catch unstable mechanisms.
* **Verification:** Recovers nodal reactions via `R = K u - F` and reports the global equilibrium residual live on screen.
* **Postprocessing:** Computes axial force, engineering stress, microstrain, elongation, Factor of Safety, and yielding alerts across four engineering geometries (Warren Bridge, Pratt Bridge, Cantilever Crane, Fink Roof).

## Repository Structure

```text
physics-simulations/
  index.html            Landing page and simulation directory
  truss-fea/            Open source 2D Direct Stiffness Method FEA solver
  optics/               Mirrors, lenses, ray tracing, and classroom modes
  photoelectric/        Einstein photoelectric effect with 4 live graphs
  waves/                Dual wave superposition and Web Audio synthesis
  efield/               Interactive Coulomb electric field visualizer
  projectile/           2D parabolic kinematics simulator
  pendulum/             Simple harmonic motion and energy bar simulator
  shared/               Shared theme CSS and navigation utilities
  LICENSE               Licensing terms
```

## Technical Stack

* **Rendering:** HTML5 Canvas with devicePixelRatio scaling and 60 FPS animation loops
* **Mathematics:** First principles numerical solvers in ES6 JavaScript (zero external physics engines)
* **Audio:** Web Audio API procedural synthesis
* **Typesetting:** MathJax 3 for live LaTeX derivations
* **UI:** Responsive glassmorphism layout with inline SVG iconography

## Curriculum Alignment

* CBSE Class 10, 11, and 12 (NCERT)
* IGCSE and Cambridge A Level Physics
* SAT Physics Subject Test
* Introductory Undergraduate Engineering Mechanics (Statics and Mechanics of Materials)

## License & Inquiries

Copyright (c) 2026 Jimit Pandya. All rights reserved.

* The `truss-fea/` solver module is provided open source under the MIT license for educational and technical review.
* The remaining educational simulation modules are licensed under CC BY NC ND 4.0, with core simulation logic kept obfuscated to prevent unauthorized commercial copying.

For commercial licensing, AI physics evaluation, or collaboration: `jimitpandya21@gmail.com`
