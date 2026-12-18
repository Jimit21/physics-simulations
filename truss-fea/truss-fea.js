/**
 * 2D Structural Truss Finite Element Analysis (FEA) Simulator
 * Method: Direct Stiffness Method (DSM) with Gaussian Elimination (Partial Pivoting)
 * Author: Jimit Pandya, MSc Physics
 * License: MIT (Open showcase module for computational physics review)
 */

(() => {
    "use strict";

    // Material presets (Young's modulus in GPa, yield strength in MPa)
    const MATERIALS = {
        steel: { label: "Structural Steel (A36)", E: 200, yield: 250 },
        aluminum: { label: "Aluminum 6061 T6", E: 69, yield: 276 },
        titanium: { label: "Titanium Ti 6Al 4V", E: 116, yield: 880 },
        timber: { label: "Douglas Fir Timber", E: 11, yield: 45 }
    };

    // Engineering truss geometries in meters
    // Support codes: "pin" fixes (ux, uy), "roller" fixes (uy)
    const PRESETS = {
        warren: {
            name: "Warren Bridge",
            defaultLoadNode: 2,
            nodes: [
                { id: 0, x: 0, y: 0, support: "pin" },
                { id: 1, x: 3, y: 0 },
                { id: 2, x: 6, y: 0 },
                { id: 3, x: 9, y: 0 },
                { id: 4, x: 12, y: 0, support: "roller" },
                { id: 5, x: 1.5, y: 2.6 },
                { id: 6, x: 4.5, y: 2.6 },
                { id: 7, x: 7.5, y: 2.6 },
                { id: 8, x: 10.5, y: 2.6 }
            ],
            members: [
                [0, 1], [1, 2], [2, 3], [3, 4],
                [5, 6], [6, 7], [7, 8],
                [0, 5], [5, 1], [1, 6], [6, 2], [2, 7], [7, 3], [3, 8], [8, 4]
            ]
        },
        pratt: {
            name: "Pratt Bridge",
            defaultLoadNode: 2,
            nodes: [
                { id: 0, x: 0, y: 0, support: "pin" },
                { id: 1, x: 3, y: 0 },
                { id: 2, x: 6, y: 0 },
                { id: 3, x: 9, y: 0 },
                { id: 4, x: 12, y: 0, support: "roller" },
                { id: 5, x: 3, y: 3 },
                { id: 6, x: 6, y: 3 },
                { id: 7, x: 9, y: 3 }
            ],
            members: [
                [0, 1], [1, 2], [2, 3], [3, 4],
                [5, 6], [6, 7],
                [0, 5], [5, 1], [6, 2], [7, 3], [7, 4],
                [5, 2], [7, 2]
            ]
        },
        cantilever: {
            name: "Cantilever Crane",
            defaultLoadNode: 3,
            nodes: [
                { id: 0, x: 0, y: 0, support: "pin" },
                { id: 1, x: 3, y: 0 },
                { id: 2, x: 6, y: 0 },
                { id: 3, x: 9, y: 0 },
                { id: 4, x: 0, y: 2.8, support: "pin" },
                { id: 5, x: 3, y: 2.8 },
                { id: 6, x: 6, y: 2.2 },
                { id: 7, x: 9, y: 1.5 }
            ],
            members: [
                [0, 1], [1, 2], [2, 3],
                [4, 5], [5, 6], [6, 7],
                [1, 5], [2, 6], [3, 7],
                [4, 1], [5, 2], [6, 3]
            ]
        },
        fink: {
            name: "Fink Roof Truss",
            defaultLoadNode: 5,
            nodes: [
                { id: 0, x: 0, y: 0, support: "pin" },
                { id: 1, x: 3, y: 0 },
                { id: 2, x: 6, y: 0 },
                { id: 3, x: 9, y: 0, support: "roller" },
                { id: 4, x: 2.25, y: 1.9 },
                { id: 5, x: 4.5, y: 3.8 },
                { id: 6, x: 6.75, y: 1.9 }
            ],
            members: [
                [0, 1], [1, 2], [2, 3],
                [0, 4], [4, 5], [5, 6], [6, 3],
                [4, 1], [1, 5], [5, 2], [2, 6]
            ]
        }
    };

    const state = {
        presetKey: "warren",
        materialKey: "steel",
        loadKN: 80,
        loadAngleDeg: -90,
        loadNodeId: 2,
        E_GPa: 200,
        areaCm2: 12,
        yieldMPa: 250,
        deformScale: 60,
        showGhost: true,
        showStressLabels: true,
        showNodeIds: false,
        showReactions: true,
        animateLoad: false,
        selectedMember: null,
        hoveredMember: null,
        hoveredNode: null,
        phase: 0,
        result: null,
        view: null
    };

    // Cached DOM elements
    const els = {};

    /**
     * Solves A * x = b using Gaussian elimination with partial pivoting.
     * Returns null if matrix is singular or numerically unstable.
     */
    function solveLinearSystem(A, b) {
        const n = b.length;
        const M = A.map((row, i) => [...row, b[i]]);

        for (let col = 0; col < n; col++) {
            let pivotRow = col;
            let maxAbs = Math.abs(M[col][col]);
            for (let row = col + 1; row < n; row++) {
                const candidate = Math.abs(M[row][col]);
                if (candidate > maxAbs) {
                    maxAbs = candidate;
                    pivotRow = row;
                }
            }
            if (maxAbs < 1e-10) {
                return null;
            }
            if (pivotRow !== col) {
                const tmp = M[col];
                M[col] = M[pivotRow];
                M[pivotRow] = tmp;
            }

            const pivot = M[col][col];
            for (let row = col + 1; row < n; row++) {
                const factor = M[row][col] / pivot;
                if (factor === 0) continue;
                for (let j = col; j <= n; j++) {
                    M[row][j] -= factor * M[col][j];
                }
            }
        }

        const x = new Array(n).fill(0);
        for (let row = n - 1; row >= 0; row--) {
            let sum = M[row][n];
            for (let j = row + 1; j < n; j++) {
                sum -= M[row][j] * x[j];
            }
            x[row] = sum / M[row][row];
        }
        return x;
    }

    /**
     * Direct Stiffness Method solver for a 2D pin jointed truss.
     * Converts inputs to SI units (N, m, Pa) internally for exact physics.
     */
    function solveTruss(preset, loadKN, loadAngleDeg, loadNodeId, E_GPa, areaCm2, yieldMPa) {
        const nodes = preset.nodes;
        const members = preset.members;
        const nNodes = nodes.length;
        const ndof = nNodes * 2;

        const E = E_GPa * 1e9;        // Pa
        const A = areaCm2 * 1e-4;     // m^2
        const P = loadKN * 1e3;       // N
        const theta = (loadAngleDeg * Math.PI) / 180;
        const yieldPa = yieldMPa * 1e6;

        // Global stiffness matrix K (dense symmetric) and force vector F
        const K = Array.from({ length: ndof }, () => new Array(ndof).fill(0));
        const F = new Array(ndof).fill(0);

        // Apply external point load at chosen node
        const loadFx = P * Math.cos(theta);
        const loadFy = P * Math.sin(theta);
        F[loadNodeId * 2] = loadFx;
        F[loadNodeId * 2 + 1] = loadFy;

        // Precompute element geometry and assemble global stiffness matrix
        const geom = members.map(([i, j], idx) => {
            const ni = nodes[i];
            const nj = nodes[j];
            const dx = nj.x - ni.x;
            const dy = nj.y - ni.y;
            const L = Math.hypot(dx, dy);
            const c = dx / L;
            const s = dy / L;
            const kBar = (E * A) / L;

            const cc = c * c;
            const ss = s * s;
            const cs = c * s;

            const ke = [
                [ cc,  cs, -cc, -cs],
                [ cs,  ss, -cs, -ss],
                [-cc, -cs,  cc,  cs],
                [-cs, -ss,  cs,  ss]
            ];

            const dofs = [i * 2, i * 2 + 1, j * 2, j * 2 + 1];
            for (let r = 0; r < 4; r++) {
                for (let q = 0; q < 4; q++) {
                    K[dofs[r]][dofs[q]] += kBar * ke[r][q];
                }
            }

            return { idx, i, j, L, c, s, dofs };
        });

        // Identify fixed and free degrees of freedom
        const fixed = new Array(ndof).fill(false);
        nodes.forEach((n) => {
            if (n.support === "pin") {
                fixed[n.id * 2] = true;
                fixed[n.id * 2 + 1] = true;
            } else if (n.support === "roller") {
                fixed[n.id * 2 + 1] = true;
            }
        });

        const freeDofs = [];
        for (let d = 0; d < ndof; d++) {
            if (!fixed[d]) freeDofs.push(d);
        }

        // Partition Kff and Ff for the reduced system
        const Kff = freeDofs.map((r) => freeDofs.map((q) => K[r][q]));
        const Ff = freeDofs.map((r) => F[r]);
        const uf = solveLinearSystem(Kff, Ff);

        if (!uf) {
            return { singular: true, error: "Singular stiffness matrix. Check supports." };
        }

        // Full displacement vector u (m)
        const u = new Array(ndof).fill(0);
        freeDofs.forEach((dof, idx) => {
            u[dof] = uf[idx];
        });

        // Recover full nodal reaction forces: R = K * u - F
        const reactions = [];
        let sumRx = 0;
        let sumRy = 0;
        nodes.forEach((n) => {
            let rx = 0;
            let ry = 0;
            if (fixed[n.id * 2]) {
                let ku = 0;
                for (let j = 0; j < ndof; j++) ku += K[n.id * 2][j] * u[j];
                rx = ku - F[n.id * 2];
                sumRx += rx;
            }
            if (fixed[n.id * 2 + 1]) {
                let ku = 0;
                for (let j = 0; j < ndof; j++) ku += K[n.id * 2 + 1][j] * u[j];
                ry = ku - F[n.id * 2 + 1];
                sumRy += ry;
            }
            if (n.support) {
                reactions.push({ id: n.id, rx, ry });
            }
        });

        // Postprocess element axial elongation, strain, stress, force, and FOS
        let maxAbsStress = 0;
        let maxAbsForce = 0;
        let criticalMember = null;
        let yieldedCount = 0;

        const memberResults = geom.map((g) => {
            const ui = u[g.i * 2];
            const vi = u[g.i * 2 + 1];
            const uj = u[g.j * 2];
            const vj = u[g.j * 2 + 1];

            const elongation = (uj - ui) * g.c + (vj - vi) * g.s; // m
            const strain = elongation / g.L;                       // dimensionless
            const stress = E * strain;                             // Pa (+ tension, - compression)
            const force = stress * A;                              // N
            const absStress = Math.abs(stress);
            const fos = absStress > 1 ? yieldPa / absStress : Infinity;
            const yielded = absStress > yieldPa;

            if (yielded) yieldedCount++;
            if (absStress > maxAbsStress) {
                maxAbsStress = absStress;
                criticalMember = g.idx;
            }
            if (Math.abs(force) > maxAbsForce) {
                maxAbsForce = Math.abs(force);
            }

            let mode = "Zero";
            if (force > 10) mode = "Tension";
            else if (force < -10) mode = "Compression";

            return {
                idx: g.idx,
                i: g.i,
                j: g.j,
                length: g.L,
                elongationMm: elongation * 1e3,
                strainMicro: strain * 1e6,
                forceKN: force / 1e3,
                stressMPa: stress / 1e6,
                fos,
                yielded,
                mode
            };
        });

        // Maximum nodal displacement magnitude
        let maxDispMm = 0;
        let maxDispNode = 0;
        nodes.forEach((n) => {
            const mag = Math.hypot(u[n.id * 2], u[n.id * 2 + 1]) * 1e3;
            if (mag > maxDispMm) {
                maxDispMm = mag;
                maxDispNode = n.id;
            }
        });

        // Global static equilibrium residual (should approach 0 N)
        const eqFx = (sumRx + loadFx) / 1e3;
        const eqFy = (sumRy + loadFy) / 1e3;

        return {
            singular: false,
            u,
            reactions,
            memberResults,
            maxAbsStressMPa: maxAbsStress / 1e6,
            maxAbsForceKN: maxAbsForce / 1e3,
            maxDispMm,
            maxDispNode,
            criticalMember,
            yieldedCount,
            minFOS: maxAbsStress > 1 ? yieldPa / maxAbsStress : Infinity,
            eqResidualKN: Math.hypot(eqFx, eqFy),
            loadFxKN: loadFx / 1e3,
            loadFyKN: loadFy / 1e3
        };
    }

    /**
     * Maps signed axial stress to a smooth diverging color:
     * Blue (#38bdf8) = Compression, Slate (#64748b) = Neutral, Red (#ef4444) = Tension.
     */
    function stressToColor(stressMPa, refMPa) {
        const safeRef = Math.max(refMPa, 1e-3);
        const t = Math.max(-1, Math.min(1, stressMPa / safeRef));
        if (t >= 0) {
            const r = Math.round(100 + (239 - 100) * t);
            const g = Math.round(116 + (68 - 116) * t);
            const b = Math.round(139 + (68 - 139) * t);
            return `rgb(${r}, ${g}, ${b})`;
        }
        const a = -t;
        const r = Math.round(100 + (56 - 100) * a);
        const g = Math.round(116 + (189 - 116) * a);
        const b = Math.round(139 + (248 - 139) * a);
        return `rgb(${r}, ${g}, ${b})`;
    }

    /**
     * Computes world to canvas mapping with generous margins for arrows and labels.
     */
    function computeViewport(preset, width, height) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        preset.nodes.forEach((n) => {
            if (n.x < minX) minX = n.x;
            if (n.x > maxX) maxX = n.x;
            if (n.y < minY) minY = n.y;
            if (n.y > maxY) maxY = n.y;
        });

        const spanX = Math.max(maxX - minX, 1);
        const spanY = Math.max(maxY - minY, 1);
        const padX = Math.min(width * 0.14, 95);
        const padTop = Math.min(height * 0.18, 78);
        const padBottom = Math.min(height * 0.24, 108);

        const scale = Math.min(
            (width - padX * 2) / spanX,
            (height - padTop - padBottom) / spanY
        );

        const cxWorld = (minX + maxX) / 2;
        const cyWorld = (minY + maxY) / 2;
        const cxCanvas = width / 2;
        const cyCanvas = padTop + (height - padTop - padBottom) / 2;

        return {
            scale,
            toX: (x) => cxCanvas + (x - cxWorld) * scale,
            toY: (y) => cyCanvas - (y - cyWorld) * scale
        };
    }

    function drawArrow(ctx, x1, y1, x2, y2, color, lineWidth = 2.5, headLen = 10) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        if (len < 2) return;
        const angle = Math.atan2(dy, dx);

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = "round";

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawSupport(ctx, x, y, type) {
        ctx.save();
        ctx.strokeStyle = "#94a3b8";
        ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
        ctx.lineWidth = 1.8;

        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 12, y + 18);
        ctx.lineTo(x + 12, y + 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (type === "roller") {
            ctx.beginPath();
            ctx.arc(x - 6, y + 22, 3.5, 0, Math.PI * 2);
            ctx.arc(x + 6, y + 22, 3.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x - 16, y + 26.5);
            ctx.lineTo(x + 16, y + 26.5);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.moveTo(x - 16, y + 18);
            ctx.lineTo(x + 16, y + 18);
            ctx.stroke();
            for (let hx = -13; hx <= 13; hx += 6.5) {
                ctx.beginPath();
                ctx.moveTo(x + hx, y + 18);
                ctx.lineTo(x + hx - 4, y + 24);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    function render() {
        const canvas = els.canvas;
        const wrap = canvas.parentElement;
        const rect = wrap.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const width = Math.max(300, Math.floor(rect.width));
        const height = Math.max(260, Math.floor(rect.height));

        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
        }

        const ctx = canvas.getContext("2d");
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        // Engineering grid background
        ctx.save();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
        ctx.lineWidth = 1;
        const gridStep = 36;
        for (let gx = 0; gx < width; gx += gridStep) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, height);
            ctx.stroke();
        }
        for (let gy = 0; gy < height; gy += gridStep) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(width, gy);
            ctx.stroke();
        }
        ctx.restore();

        const preset = PRESETS[state.presetKey];
        const res = state.result;
        const view = computeViewport(preset, width, height);
        state.view = view;

        if (!res || res.singular) return;

        // Displaced coordinates (clamped visually so extreme sliders remain readable)
        const dispNodes = preset.nodes.map((n) => {
            const ux = res.u[n.id * 2] * state.deformScale;
            const uy = res.u[n.id * 2 + 1] * state.deformScale;
            return {
                id: n.id,
                x0: view.toX(n.x),
                y0: view.toY(n.y),
                x: view.toX(n.x + ux),
                y: view.toY(n.y + uy),
                support: n.support
            };
        });

        // 1. Undeformed ghost mesh
        if (state.showGhost) {
            ctx.save();
            ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 5]);
            preset.members.forEach(([i, j]) => {
                ctx.beginPath();
                ctx.moveTo(dispNodes[i].x0, dispNodes[i].y0);
                ctx.lineTo(dispNodes[j].x0, dispNodes[j].y0);
                ctx.stroke();
            });
            ctx.restore();
        }

        // 2. Supports at fixed positions
        dispNodes.forEach((n) => {
            if (n.support) drawSupport(ctx, n.x0, n.y0, n.support);
        });

        // 3. Deformed members colored by axial stress
        const colorRef = Math.max(res.maxAbsStressMPa, state.yieldMPa * 0.25);
        res.memberResults.forEach((m) => {
            const ni = dispNodes[m.i];
            const nj = dispNodes[m.j];
            const color = stressToColor(m.stressMPa, colorRef);
            const isSelected = state.selectedMember === m.idx || state.hoveredMember === m.idx;

            ctx.save();
            if (m.yielded) {
                ctx.strokeStyle = "rgba(239, 68, 68, 0.45)";
                ctx.lineWidth = isSelected ? 15 : 12;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(ni.x, ni.y);
                ctx.lineTo(nj.x, nj.y);
                ctx.stroke();
            } else if (isSelected) {
                ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
                ctx.lineWidth = 11;
                ctx.lineCap = "round";
                ctx.beginPath();
                ctx.moveTo(ni.x, ni.y);
                ctx.lineTo(nj.x, nj.y);
                ctx.stroke();
            }

            ctx.strokeStyle = color;
            ctx.lineWidth = isSelected ? 6.5 : 5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(ni.x, ni.y);
            ctx.lineTo(nj.x, nj.y);
            ctx.stroke();

            if (state.showStressLabels && (isSelected || res.memberResults.length <= 16)) {
                const mx = (ni.x + nj.x) / 2;
                const my = (ni.y + nj.y) / 2;
                const label = `${m.stressMPa >= 0 ? "+" : ""}${m.stressMPa.toFixed(1)}`;
                ctx.font = "600 10px Outfit, sans-serif";
                const tw = ctx.measureText(label).width;
                ctx.fillStyle = "rgba(2, 6, 23, 0.82)";
                ctx.fillRect(mx - tw / 2 - 4, my - 8, tw + 8, 15);
                ctx.fillStyle = m.yielded ? "#fca5a5" : "#e2e8f0";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(label, mx, my);
            }
            ctx.restore();
        });

        // 4. Support reaction force arrows
        if (state.showReactions) {
            res.reactions.forEach((r) => {
                const n = dispNodes[r.id];
                const rMagKN = Math.hypot(r.rx, r.ry) / 1e3;
                if (rMagKN < 0.05) return;
                const arrowLen = Math.min(72, Math.max(24, (rMagKN / Math.max(Math.abs(state.loadKN), 10)) * 52));
                const ux = r.rx / (rMagKN * 1e3);
                const uy = r.ry / (rMagKN * 1e3);
                const startX = n.x0 - ux * (arrowLen + 28);
                const startY = n.y0 + uy * (arrowLen + 28);
                const endX = n.x0 - ux * 28;
                const endY = n.y0 + uy * 28;
                drawArrow(ctx, startX, startY, endX, endY, "#22c55e", 2.2, 8);

                ctx.save();
                ctx.font = "600 10.5px Outfit, sans-serif";
                ctx.fillStyle = "#86efac";
                ctx.textAlign = "center";
                ctx.fillText(`R=${rMagKN.toFixed(1)} kN`, startX, startY + (uy > 0 ? 12 : -8));
                ctx.restore();
            });
        }

        // 5. Applied external load vector
        const ln = dispNodes[state.loadNodeId];
        if (ln && Math.abs(state.loadKN) > 0.1) {
            const effectiveLoad = state.animateLoad
                ? state.loadKN * (0.2 + 0.8 * Math.abs(Math.sin(state.phase)))
                : state.loadKN;
            const theta = (state.loadAngleDeg * Math.PI) / 180;
            const len = Math.min(82, Math.max(30, 32 + Math.abs(effectiveLoad) * 0.25));
            const dx = Math.cos(theta) * len;
            const dy = -Math.sin(theta) * len;
            drawArrow(ctx, ln.x - dx, ln.y - dy, ln.x - Math.cos(theta) * 8, ln.y + Math.sin(theta) * 8, "#fbbf24", 3, 10);

            ctx.save();
            ctx.font = "700 11.5px Outfit, sans-serif";
            ctx.fillStyle = "#fde68a";
            ctx.textAlign = "center";
            ctx.fillText(`P=${effectiveLoad.toFixed(1)} kN`, ln.x - dx, ln.y - dy - 10);
            ctx.restore();
        }

        // 6. Nodes
        dispNodes.forEach((n) => {
            const isLoadNode = n.id === state.loadNodeId;
            const isHover = n.id === state.hoveredNode;

            ctx.save();
            ctx.beginPath();
            ctx.arc(n.x, n.y, isLoadNode ? 7.5 : isHover ? 7 : 5.5, 0, Math.PI * 2);
            ctx.fillStyle = isLoadNode ? "#fbbf24" : n.support ? "#22c55e" : "#f8fafc";
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#020617";
            ctx.stroke();

            if (state.showNodeIds || isHover || isLoadNode) {
                ctx.font = "700 10px Outfit, sans-serif";
                ctx.fillStyle = "#e2e8f0";
                ctx.textAlign = "left";
                ctx.textBaseline = "bottom";
                ctx.fillText(`N${n.id}`, n.x + 8, n.y - 6);
            }
            ctx.restore();
        });
    }

    function updateUI(effectiveLoadKN) {
        const res = state.result;
        if (!res || res.singular) {
            els.banner.className = "fea-status-banner danger";
            els.bannerText.textContent = res ? res.error : "Solver error.";
            return;
        }

        els.kpiDisp.textContent = `${res.maxDispMm.toFixed(2)} mm`;
        els.kpiDispSub.textContent = `At Node N${res.maxDispNode}`;
        els.kpiStress.textContent = `${res.maxAbsStressMPa.toFixed(1)} MPa`;
        els.kpiStressSub.textContent = `Member M${res.criticalMember !== null ? res.criticalMember + 1 : 0}`;
        els.kpiFos.textContent = res.minFOS === Infinity ? "Safe" : res.minFOS.toFixed(2);
        els.kpiFosSub.textContent = `Yield: ${state.yieldMPa} MPa`;
        els.kpiEq.textContent = `${res.eqResidualKN.toExponential(1)} kN`;
        els.kpiEqSub.textContent = `Load: ${effectiveLoadKN.toFixed(1)} kN`;

        els.legendMin.textContent = `-${res.maxAbsStressMPa.toFixed(0)} MPa`;
        els.legendMax.textContent = `+${res.maxAbsStressMPa.toFixed(0)} MPa`;

        if (res.yieldedCount > 0) {
            els.banner.className = "fea-status-banner danger";
            els.bannerText.textContent = `Yield limit exceeded in ${res.yieldedCount} member(s). Increase cross section area or reduce load.`;
        } else if (res.minFOS < 1.5) {
            els.banner.className = "fea-status-banner warning";
            els.bannerText.textContent = `Marginal safety factor (FOS ${res.minFOS.toFixed(2)}). Design operates close to yield.`;
        } else {
            els.banner.className = "fea-status-banner";
            els.bannerText.textContent = `All ${res.memberResults.length} members within elastic limit. Static equilibrium verified.`;
        }

        els.bannerMeta.textContent = `Active Load Node: N${state.loadNodeId}`;

        // Populate member forces table
        const rowsHtml = res.memberResults.map((m) => {
            const pillClass = m.yielded
                ? "state-yield"
                : m.mode === "Tension"
                    ? "state-tension"
                    : m.mode === "Compression"
                        ? "state-compression"
                        : "state-zero";
            const pillLabel = m.yielded ? "Yielding" : m.mode;
            const selectedCls = state.selectedMember === m.idx ? "selected" : "";
            return `
                <tr data-midx="${m.idx}" class="${selectedCls}">
                    <td>M${m.idx + 1}</td>
                    <td>N${m.i} to N${m.j}</td>
                    <td>${m.length.toFixed(2)}</td>
                    <td>${m.forceKN >= 0 ? "+" : ""}${m.forceKN.toFixed(2)}</td>
                    <td>${m.stressMPa >= 0 ? "+" : ""}${m.stressMPa.toFixed(2)}</td>
                    <td>${m.strainMicro.toFixed(1)}</td>
                    <td>${m.elongationMm >= 0 ? "+" : ""}${m.elongationMm.toFixed(3)}</td>
                    <td>${m.fos === Infinity ? "Inf" : m.fos.toFixed(2)}</td>
                    <td><span class="state-pill ${pillClass}">${pillLabel}</span></td>
                </tr>`;
        }).join("");
        els.tableBody.innerHTML = rowsHtml;

        els.tableBody.querySelectorAll("tr").forEach((tr) => {
            tr.addEventListener("click", () => {
                state.selectedMember = Number(tr.dataset.midx);
                updateInspector();
                render();
                els.tableBody.querySelectorAll("tr").forEach((r) => r.classList.remove("selected"));
                tr.classList.add("selected");
            });
        });

        updateInspector();
    }

    function updateInspector() {
        const res = state.result;
        if (!res || res.singular) return;
        const idx = state.hoveredMember !== null ? state.hoveredMember : state.selectedMember;
        if (idx === null || !res.memberResults[idx]) {
            els.inspector.innerHTML = "Click or hover any member on the canvas to inspect axial force, stress, strain, and Factor of Safety. Click any free node to move the applied load.";
            return;
        }
        const m = res.memberResults[idx];
        els.inspector.innerHTML = `
            <strong>Member M${m.idx + 1} (N${m.i} to N${m.j})</strong><br>
            State: <strong>${m.yielded ? "Yielding" : m.mode}</strong> | Length: ${m.length.toFixed(2)} m<br>
            Axial Force: <strong>${m.forceKN >= 0 ? "+" : ""}${m.forceKN.toFixed(2)} kN</strong><br>
            Axial Stress: <strong>${m.stressMPa >= 0 ? "+" : ""}${m.stressMPa.toFixed(2)} MPa</strong><br>
            Strain: ${m.strainMicro.toFixed(1)} microstrain | Elongation: ${m.elongationMm.toFixed(3)} mm<br>
            Factor of Safety: <strong>${m.fos === Infinity ? "Inf" : m.fos.toFixed(2)}</strong>
        `;
    }

    function recomputeAndDraw() {
        const preset = PRESETS[state.presetKey];
        const effectiveLoad = state.animateLoad
            ? state.loadKN * (0.2 + 0.8 * Math.abs(Math.sin(state.phase)))
            : state.loadKN;

        state.result = solveTruss(
            preset,
            effectiveLoad,
            state.loadAngleDeg,
            state.loadNodeId,
            state.E_GPa,
            state.areaCm2,
            state.yieldMPa
        );
        updateUI(effectiveLoad);
        render();
    }

    function pointToSegmentDist(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) return Math.hypot(px - x1, py - y1);
        const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
        return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    function hitTest(clientX, clientY) {
        if (!state.view || !state.result || state.result.singular) return { node: null, member: null };
        const rect = els.canvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        const preset = PRESETS[state.presetKey];

        const coords = preset.nodes.map((n) => ({
            id: n.id,
            support: n.support,
            x: state.view.toX(n.x + state.result.u[n.id * 2] * state.deformScale),
            y: state.view.toY(n.y + state.result.u[n.id * 2 + 1] * state.deformScale)
        }));

        let hitNode = null;
        let minNodeDist = 14;
        coords.forEach((n) => {
            const d = Math.hypot(px - n.x, py - n.y);
            if (d < minNodeDist) {
                minNodeDist = d;
                hitNode = n;
            }
        });

        let hitMember = null;
        let minMemDist = 9;
        preset.members.forEach(([i, j], idx) => {
            const d = pointToSegmentDist(px, py, coords[i].x, coords[i].y, coords[j].x, coords[j].y);
            if (d < minMemDist) {
                minMemDist = d;
                hitMember = idx;
            }
        });

        return { node: hitNode, member: hitMember };
    }

    let rafId = null;
    function tick() {
        if (!state.animateLoad) {
            rafId = null;
            return;
        }
        state.phase += 0.03;
        recomputeAndDraw();
        rafId = requestAnimationFrame(tick);
    }

    function loadPreset(key) {
        state.presetKey = key;
        state.loadNodeId = PRESETS[key].defaultLoadNode;
        state.selectedMember = null;
        state.hoveredMember = null;
        document.querySelectorAll("[data-preset]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.preset === key);
        });
        recomputeAndDraw();
    }

    function init() {
        els.canvas = document.getElementById("fea-canvas");
        els.material = document.getElementById("fea-material");
        els.load = document.getElementById("fea-load");
        els.angle = document.getElementById("fea-angle");
        els.E = document.getElementById("fea-E");
        els.area = document.getElementById("fea-area");
        els.yield = document.getElementById("fea-yield");
        els.scale = document.getElementById("fea-scale");

        els.valLoad = document.getElementById("val-load");
        els.valAngle = document.getElementById("val-angle");
        els.valE = document.getElementById("val-E");
        els.valArea = document.getElementById("val-area");
        els.valYield = document.getElementById("val-yield");
        els.valScale = document.getElementById("val-scale");

        els.chkGhost = document.getElementById("chk-ghost");
        els.chkStress = document.getElementById("chk-stress");
        els.chkNodes = document.getElementById("chk-nodes");
        els.chkReactions = document.getElementById("chk-reactions");
        els.btnAnimate = document.getElementById("btn-animate");
        els.btnReset = document.getElementById("btn-reset");

        els.kpiDisp = document.getElementById("kpi-disp");
        els.kpiDispSub = document.getElementById("kpi-disp-sub");
        els.kpiStress = document.getElementById("kpi-stress");
        els.kpiStressSub = document.getElementById("kpi-stress-sub");
        els.kpiFos = document.getElementById("kpi-fos");
        els.kpiFosSub = document.getElementById("kpi-fos-sub");
        els.kpiEq = document.getElementById("kpi-eq");
        els.kpiEqSub = document.getElementById("kpi-eq-sub");

        els.legendMin = document.getElementById("legend-min");
        els.legendMax = document.getElementById("legend-max");
        els.banner = document.getElementById("fea-banner");
        els.bannerText = document.getElementById("fea-banner-text");
        els.bannerMeta = document.getElementById("fea-banner-meta");
        els.inspector = document.getElementById("fea-inspector");
        els.tableBody = document.getElementById("fea-table-body");

        // Preset buttons
        document.querySelectorAll("[data-preset]").forEach((btn) => {
            btn.addEventListener("click", () => loadPreset(btn.dataset.preset));
        });

        // Material selector
        els.material.addEventListener("change", () => {
            const mat = MATERIALS[els.material.value];
            if (!mat) return;
            state.materialKey = els.material.value;
            state.E_GPa = mat.E;
            state.yieldMPa = mat.yield;
            els.E.value = mat.E;
            els.yield.value = mat.yield;
            els.valE.textContent = `${mat.E} GPa`;
            els.valYield.textContent = `${mat.yield} MPa`;
            recomputeAndDraw();
        });

        // Sliders
        els.load.addEventListener("input", () => {
            state.loadKN = Number(els.load.value);
            els.valLoad.textContent = `${state.loadKN} kN`;
            recomputeAndDraw();
        });
        els.angle.addEventListener("input", () => {
            state.loadAngleDeg = Number(els.angle.value);
            els.valAngle.textContent = `${state.loadAngleDeg} deg`;
            recomputeAndDraw();
        });
        els.E.addEventListener("input", () => {
            state.E_GPa = Number(els.E.value);
            els.valE.textContent = `${state.E_GPa} GPa`;
            recomputeAndDraw();
        });
        els.area.addEventListener("input", () => {
            state.areaCm2 = Number(els.area.value);
            els.valArea.textContent = `${state.areaCm2} cm2`;
            recomputeAndDraw();
        });
        els.yield.addEventListener("input", () => {
            state.yieldMPa = Number(els.yield.value);
            els.valYield.textContent = `${state.yieldMPa} MPa`;
            recomputeAndDraw();
        });
        els.scale.addEventListener("input", () => {
            state.deformScale = Number(els.scale.value);
            els.valScale.textContent = `${state.deformScale}x`;
            render();
        });

        // Checkboxes
        els.chkGhost.addEventListener("change", () => { state.showGhost = els.chkGhost.checked; render(); });
        els.chkStress.addEventListener("change", () => { state.showStressLabels = els.chkStress.checked; render(); });
        els.chkNodes.addEventListener("change", () => { state.showNodeIds = els.chkNodes.checked; render(); });
        els.chkReactions.addEventListener("change", () => { state.showReactions = els.chkReactions.checked; render(); });

        // Animate harmonic load toggle
        els.btnAnimate.addEventListener("click", () => {
            state.animateLoad = !state.animateLoad;
            els.btnAnimate.textContent = state.animateLoad ? "Stop Load Sweep" : "Animate Load";
            els.btnAnimate.classList.toggle("active", state.animateLoad);
            if (state.animateLoad && !rafId) {
                tick();
            } else if (!state.animateLoad) {
                recomputeAndDraw();
            }
        });

        // Reset defaults
        els.btnReset.addEventListener("click", () => {
            state.animateLoad = false;
            els.btnAnimate.textContent = "Animate Load";
            els.btnAnimate.classList.remove("active");
            state.loadKN = 80;
            state.loadAngleDeg = -90;
            state.areaCm2 = 12;
            state.deformScale = 60;
            state.materialKey = "steel";
            state.E_GPa = 200;
            state.yieldMPa = 250;
            els.material.value = "steel";
            els.load.value = 80;
            els.angle.value = -90;
            els.E.value = 200;
            els.area.value = 12;
            els.yield.value = 250;
            els.scale.value = 60;
            els.valLoad.textContent = "80 kN";
            els.valAngle.textContent = "-90 deg";
            els.valE.textContent = "200 GPa";
            els.valArea.textContent = "12 cm2";
            els.valYield.textContent = "250 MPa";
            els.valScale.textContent = "60x";
            loadPreset(state.presetKey);
        });

        // Canvas pointer interactions
        els.canvas.addEventListener("mousemove", (e) => {
            const hit = hitTest(e.clientX, e.clientY);
            const prevNode = state.hoveredNode;
            const prevMember = state.hoveredMember;
            state.hoveredNode = hit.node ? hit.node.id : null;
            state.hoveredMember = hit.node ? null : hit.member;
            els.canvas.style.cursor = (hit.node && !hit.node.support) || hit.member !== null ? "pointer" : "crosshair";
            if (prevNode !== state.hoveredNode || prevMember !== state.hoveredMember) {
                updateInspector();
                render();
            }
        });

        els.canvas.addEventListener("mouseleave", () => {
            state.hoveredNode = null;
            state.hoveredMember = null;
            updateInspector();
            render();
        });

        els.canvas.addEventListener("click", (e) => {
            const hit = hitTest(e.clientX, e.clientY);
            if (hit.node && !hit.node.support) {
                state.loadNodeId = hit.node.id;
                recomputeAndDraw();
            } else if (hit.member !== null) {
                state.selectedMember = hit.member;
                updateUI(state.animateLoad ? state.loadKN * (0.2 + 0.8 * Math.abs(Math.sin(state.phase))) : state.loadKN);
                render();
            }
        });

        window.addEventListener("resize", render);
        recomputeAndDraw();
    }

    document.addEventListener("DOMContentLoaded", init);
})();
