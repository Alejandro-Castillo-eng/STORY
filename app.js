// Global application state
let appData = {
    students: [],
    campuses: [],
    studyModes: [],
    ageRanges: [],
    programs: [],
    schema: {}
};

// Filter state
let activeFilters = {
    campus: 'ALL',
    ageRange: 'ALL',
    program: 'ALL',
    gender: 'ALL'
};

// Table sorting state
let tableSort = {
    column: 'rate',    // 'total', 'reinc', or 'rate'
    direction: 'desc'  // 'asc' or 'desc'
};

// Chart instances
let charts = {};

// Theme colors from style.css
const COLOR_EMPHASIS = '#ff6b6b';          // Coral (highlight)
const COLOR_NEUTRAL_ACCENT = '#475569';    // Slate Grey (neutral baseline)

// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

// Main initialization
function initApp() {
    try {
        // Read directly from the global variable defined in data.js
        const data = dashboardData;
        
        // Populate state
        appData.students = data.students;
        appData.campuses = data.campuses;
        appData.studyModes = data.study_modes;
        appData.ageRanges = data.age_ranges;
        appData.programs = data.programs;
        appData.genders = data.genders;
        
        // Map schema index
        data.schema.forEach((colName, index) => {
            appData.schema[colName] = index;
        });

        // Initialize Slicer Dropdowns
        populateSlicers();

        // Bind UI Events
        bindEvents();

        // Calculate and Render Dashboard
        updateDashboard();

    } catch (error) {
        console.error('Error loading or processing dataset:', error);
        alert('Error al procesar los datos. Por favor, revisa la consola del navegador.');
    }
}

// Helper to get student values by column name
function getVal(student, colName) {
    const colIdx = appData.schema[colName];
    return student[colIdx];
}

// Populate filters (Slicers)
function populateSlicers() {
    const campusSelect = document.getElementById('filter-campus');
    const ageSelect = document.getElementById('filter-age');
    const programSelect = document.getElementById('filter-program');

    // Campus
    appData.campuses.forEach((campus) => {
        const opt = document.createElement('option');
        opt.value = campus;
        opt.textContent = campus;
        campusSelect.appendChild(opt);
    });

    // Age Ranges
    appData.ageRanges.forEach((age) => {
        if (age !== 'Desconocido') {
            const opt = document.createElement('option');
            opt.value = age;
            opt.textContent = age;
            ageSelect.appendChild(opt);
        }
    });

    // Programs
    appData.programs.forEach((prog) => {
        if (prog !== 'OTRO') {
            const opt = document.createElement('option');
            opt.value = prog;
            opt.textContent = prog;
            programSelect.appendChild(opt);
        }
    });

    // Gender
    const genderSelect = document.getElementById('filter-gender');
    appData.genders.forEach((gender) => {
        const opt = document.createElement('option');
        opt.value = gender;
        opt.textContent = gender;
        genderSelect.appendChild(opt);
    });
}

// Bind UI Events
function bindEvents() {
    // Filter changes
    document.getElementById('filter-campus').addEventListener('change', (e) => {
        activeFilters.campus = e.target.value;
        updateDashboard();
    });

    document.getElementById('filter-age').addEventListener('change', (e) => {
        activeFilters.ageRange = e.target.value;
        updateDashboard();
    });

    document.getElementById('filter-program').addEventListener('change', (e) => {
        activeFilters.program = e.target.value;
        updateDashboard();
    });

    document.getElementById('filter-gender').addEventListener('change', (e) => {
        activeFilters.gender = e.target.value;
        updateDashboard();
    });

    // Reset filters
    document.getElementById('btn-reset-filters').addEventListener('click', () => {
        document.getElementById('filter-campus').value = 'ALL';
        document.getElementById('filter-age').value = 'ALL';
        document.getElementById('filter-program').value = 'ALL';
        document.getElementById('filter-gender').value = 'ALL';
        
        activeFilters.campus = 'ALL';
        activeFilters.ageRange = 'ALL';
        activeFilters.program = 'ALL';
        activeFilters.gender = 'ALL';

        tableSort.column = 'rate';
        tableSort.direction = 'desc';
        updateHeaderSortIcons();

        updateDashboard();
    });

    // Clickable table headers sorting
    document.querySelectorAll('#table-risk-profiles th.sortable').forEach(th => {
        th.addEventListener('click', () => {
            const column = th.getAttribute('data-sort');
            if (tableSort.column === column) {
                tableSort.direction = tableSort.direction === 'desc' ? 'asc' : 'desc';
            } else {
                tableSort.column = column;
                tableSort.direction = 'desc';
            }
            updateHeaderSortIcons();
            
            // Re-render table only
            const filtered = getFilteredStudents();
            renderRiskProfilesTable(filtered);
        });
    });
}

// Update header sort icons class and icon classes
function updateHeaderSortIcons() {
    document.querySelectorAll('#table-risk-profiles th.sortable').forEach(th => {
        const column = th.getAttribute('data-sort');
        const icon = th.querySelector('i');
        th.classList.remove('active');
        if (column === tableSort.column) {
            th.classList.add('active');
            if (tableSort.direction === 'desc') {
                icon.className = 'fa-solid fa-sort-down';
            } else {
                icon.className = 'fa-solid fa-sort-up';
            }
        } else {
            icon.className = 'fa-solid fa-sort';
        }
    });
}

// Main Filtered Data Retrieval
function getFilteredStudents() {
    return appData.students.filter(student => {
        // Campus Filter
        if (activeFilters.campus !== 'ALL') {
            const campusIdx = getVal(student, 'campus');
            if (appData.campuses[campusIdx] !== activeFilters.campus) return false;
        }

        // Age Filter
        if (activeFilters.ageRange !== 'ALL') {
            const ageIdx = getVal(student, 'age_range');
            if (appData.ageRanges[ageIdx] !== activeFilters.ageRange) return false;
        }

        // Program Filter
        if (activeFilters.program !== 'ALL') {
            const progIdx = getVal(student, 'program');
            if (appData.programs[progIdx] !== activeFilters.program) return false;
        }

        // Gender Filter
        if (activeFilters.gender !== 'ALL') {
            const genderIdx = getVal(student, 'gender');
            if (appData.genders[genderIdx] !== activeFilters.gender) return false;
        }

        return true;
    });
}

// Update Dashboard components based on active filters
function updateDashboard() {
    const filtered = getFilteredStudents();
    
    // Recalculate KPIs
    const totalEnrolled = filtered.length;
    const totalReincorporated = filtered.filter(s => getVal(s, 'enrollment') === 1).length;
    const reincorporationRate = totalEnrolled > 0 ? (totalReincorporated / totalEnrolled) * 100 : 0;
    
    const countAtRisk = filtered.filter(s => getVal(s, 'at_risk_courses') > 0).length;
    const rateAtRisk = totalEnrolled > 0 ? (countAtRisk / totalEnrolled) * 100 : 0;

    // Update UI KPI Cards
    document.getElementById('kpi-total-enrolled').textContent = totalEnrolled.toLocaleString();
    document.getElementById('kpi-total-reincorporated').textContent = totalReincorporated.toLocaleString();
    document.getElementById('kpi-rate-reincorporated').textContent = `${reincorporationRate.toFixed(2)}%`;
    document.getElementById('kpi-rate-at-risk').textContent = `${rateAtRisk.toFixed(2)}%`;

    // Render Charts
    renderFactorCharts(filtered);
    renderGenderChart(filtered);
    renderRiskProfilesTable(filtered);
}

// Helper to destroy a chart instance
function destroyChart(name) {
    if (charts[name]) {
        charts[name].destroy();
    }
}

// Chart.js Theme Overrides (Highly compact styling for stacked layout)
const chartOptionsBase = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
        legend: {
            display: false // Hide legends to maximize chart space in single canvas
        },
        tooltip: {
            backgroundColor: '#131b2e',
            titleColor: '#fff',
            bodyColor: '#e2e8f0',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            titleFont: { family: "'Outfit', sans-serif", size: 10 },
            bodyFont: { family: "'Outfit', sans-serif", size: 10 },
            padding: 6
        }
    },
    scales: {
        x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } }
        },
        y: {
            grid: { color: 'rgba(255, 255, 255, 0.04)' },
            ticks: { color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } }
        }
    }
};

/* =========================================================================
   FRANJA MEDIA (Left column - Factor Charts)
   ========================================================================= */
function renderFactorCharts(filtered) {
    
    // 1. Pago de Matrícula vs Reincorporación (March 2023)
    const unpaidStudents = filtered.filter(s => getVal(s, 'tuition_23') === 0);
    const paidStudents = filtered.filter(s => getVal(s, 'tuition_23') === 1);

    const unpaidRate = unpaidStudents.length > 0 ? (unpaidStudents.filter(s => getVal(s, 'enrollment') === 1).length / unpaidStudents.length) * 100 : 0;
    const paidRate = paidStudents.length > 0 ? (paidStudents.filter(s => getVal(s, 'enrollment') === 1).length / paidStudents.length) * 100 : 0;

    destroyChart('factorTuition');
    const tuitionCtx = document.getElementById('chart-factor-tuition').getContext('2d');
    charts['factorTuition'] = new Chart(tuitionCtx, {
        type: 'bar',
        data: {
            labels: ['Sin Pago Registrado (Marzo)', 'Con Pago Registrado (Marzo)'],
            datasets: [{
                data: [unpaidRate, paidRate],
                backgroundColor: [COLOR_EMPHASIS, COLOR_NEUTRAL_ACCENT],
                borderColor: ['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.05)'],
                borderWidth: 1,
                borderRadius: 4,
                barThickness: 32
            }]
        },
        options: {
            ...chartOptionsBase,
            indexAxis: 'y', // Horizontal bars to match styling if needed, or normal
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { callback: value => value + '%', color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } }
                }
            }
        }
    });

    // 2. Modalidad vs Reincorporación
    const modeRates = appData.studyModes.map((mode, idx) => {
        const modeStudents = filtered.filter(s => getVal(s, 'study_mode') === idx);
        const modeTotal = modeStudents.length;
        const modeReinc = modeStudents.filter(s => getVal(s, 'enrollment') === 1).length;
        const rate = modeTotal > 0 ? (modeReinc / modeTotal) * 100 : 0;
        return { name: mode, rate: rate };
    });

    // Sort by rate descending (Presencial, Virtual, Remoto)
    modeRates.sort((a, b) => b.rate - a.rate);

    destroyChart('factorMode');
    const modeCtx = document.getElementById('chart-factor-mode').getContext('2d');
    charts['factorMode'] = new Chart(modeCtx, {
        type: 'bar',
        data: {
            labels: modeRates.map(m => m.name),
            datasets: [{
                data: modeRates.map(m => m.rate),
                // Highlight highest rate (usually Presencial) with emphasis color, others neutral
                backgroundColor: modeRates.map((m, i) => i === 0 ? COLOR_EMPHASIS : COLOR_NEUTRAL_ACCENT),
                borderWidth: 0,
                borderRadius: 4,
                barThickness: 32
            }]
        },
        options: {
            ...chartOptionsBase,
            indexAxis: 'y',
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { callback: value => value + '%', color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } }
                }
            }
        }
    });

    // 3. Cursos en Riesgo: Comparación de Medias
    const regularStudents = filtered.filter(s => getVal(s, 'enrollment') === 0);
    const reincStudents = filtered.filter(s => getVal(s, 'enrollment') === 1);

    const avgRiskRegular = regularStudents.length > 0 ? (regularStudents.reduce((acc, s) => acc + getVal(s, 'at_risk_courses'), 0) / regularStudents.length) : 0;
    const avgRiskReinc = reincStudents.length > 0 ? (reincStudents.reduce((acc, s) => acc + getVal(s, 'at_risk_courses'), 0) / reincStudents.length) : 0;

    destroyChart('factorRisk');
    const riskCtx = document.getElementById('chart-factor-risk').getContext('2d');
    charts['factorRisk'] = new Chart(riskCtx, {
        type: 'bar',
        data: {
            labels: ['Regulares / Nuevos', 'Reincorporados'],
            datasets: [{
                data: [avgRiskRegular, avgRiskReinc],
                backgroundColor: [COLOR_NEUTRAL_ACCENT, COLOR_EMPHASIS],
                borderWidth: 0,
                borderRadius: 4,
                barThickness: 32
            }]
        },
        options: {
            ...chartOptionsBase,
            indexAxis: 'y',
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.04)' },
                    ticks: { color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } },
                    suggestedMax: 0.35
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { family: "'Outfit', sans-serif", size: 9 } }
                }
            }
        }
    });
}

// 4. Gender Distribution (Doughnut Chart)
function renderGenderChart(filtered) {
    const maleCount = filtered.filter(s => getVal(s, 'gender') === 1).length;
    const femaleCount = filtered.filter(s => getVal(s, 'gender') === 2).length;
    const otherCount = filtered.filter(s => getVal(s, 'gender') === 0).length;

    const labels = ['Masculino', 'Femenino'];
    const data = [maleCount, femaleCount];
    const colors = ['#38bdf8', '#f472b6']; // Light Blue and Soft Pink

    if (otherCount > 0) {
        labels.push('Otro');
        data.push(otherCount);
        colors.push('#64748b'); // Slate grey
    }

    destroyChart('genderChart');
    const genderCtx = document.getElementById('chart-gender').getContext('2d');
    charts['genderChart'] = new Chart(genderCtx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderColor: '#131b2e',
                borderWidth: 2
            }]
        },
        options: {
            ...chartOptionsBase,
            plugins: {
                ...chartOptionsBase.plugins,
                legend: {
                    display: true,
                    position: 'right',
                    labels: {
                        color: '#94a3b8',
                        font: { family: "'Outfit', sans-serif", size: 10 }
                    }
                },
                tooltip: {
                    ...chartOptionsBase.plugins.tooltip,
                    callbacks: {
                        label: (context) => {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const val = context.raw;
                            const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                            return ` ${context.label}: ${val.toLocaleString()} (${pct}%)`;
                        }
                    }
                }
            },
            cutout: '60%'
        }
    });
}

/* =========================================================================
   FRANJA INFERIOR (Combined Risk Profile Table)
   ========================================================================= */
function renderRiskProfilesTable(filtered) {
    const profileMap = {};
    
    filtered.forEach(student => {
        const campusIdx = getVal(student, 'campus');
        const modeIdx = getVal(student, 'study_mode');
        const hasRisk = getVal(student, 'at_risk_courses') > 0 ? 1 : 0;
        
        const key = `${campusIdx}_${modeIdx}_${hasRisk}`;
        if (!profileMap[key]) {
            profileMap[key] = {
                campus: appData.campuses[campusIdx],
                mode: appData.studyModes[modeIdx],
                hasRisk: hasRisk,
                total: 0,
                reinc: 0
            };
        }
        profileMap[key].total++;
        if (getVal(student, 'enrollment') === 1) {
            profileMap[key].reinc++;
        }
    });

    const profiles = Object.values(profileMap).map(p => {
        p.rate = p.total > 0 ? (p.reinc / p.total) * 100 : 0;
        return p;
    }).filter(p => p.total >= 8); // Minimum count filter for statistics

    // Sort profiles based on active sort settings
    profiles.sort((a, b) => {
        let valA = a[tableSort.column];
        let valB = b[tableSort.column];
        
        if (tableSort.direction === 'desc') {
            return valB - valA;
        } else {
            return valA - valB;
        }
    });

    const tbody = document.querySelector('#table-risk-profiles tbody');
    tbody.innerHTML = '';

    // Take top 5 profiles
    const topProfiles = profiles.slice(0, 5);
    topProfiles.forEach(p => {
        const tr = document.createElement('tr');
        
        // Propension Label
        let badgeClass = 'low';
        let badgeText = 'Baja';
        if (p.rate >= 10) {
            badgeClass = 'high';
            badgeText = 'Muy Alta';
        } else if (p.rate >= 5) {
            badgeClass = 'medium';
            badgeText = 'Alta';
        }

        tr.innerHTML = `
            <td><strong>${p.campus}</strong></td>
            <td>${p.mode}</td>
            <td>${p.hasRisk ? '<span style="color: var(--color-emphasis); font-weight: 600;"><i class="fa-solid fa-circle-exclamation"></i> Sí</span>' : '<span style="color: var(--text-muted);">No</span>'}</td>
            <td>${p.total.toLocaleString()}</td>
            <td>${p.reinc.toLocaleString()}</td>
            <td style="font-weight: 700; color: ${p.rate >= 10 ? 'var(--color-emphasis)' : 'var(--text-primary)'}">${p.rate.toFixed(2)}%</td>
            <td><span class="badge-risk ${badgeClass}">${badgeText}</span></td>
        `;
        tbody.appendChild(tr);
    });
}
