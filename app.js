// Catégories disponibles selon le type d'opération
const CATEGORIES = {
    gain: [
        'Réservation Airbnb',
        'Réservation Booking',
        'Réservation Directe',
        'Frais de ménage perçus',
        'Conciergerie',
        'Autre revenu'
    ],
    depense: [
        'Ménage & Blanchisserie',
        'Conciergerie',
        'Électricité / Eau / Gaz',
        'Internet & Abonnements',
        'Entretien & Réparations',
        'Consommables & Accueil',
        'Taxe de séjour / Impôts',
        'Ameublement & Déco'
    ]
};

// Jeu de données initial pour visualiser les graphiques immédiatement
const DEMO_DATA = [
    { id: 1, type: 'gain', title: 'Séjour Famille Martin (5 nuits)', amount: 460, category: 'Réservation Airbnb', brand: '', date: '2026-07-04' },
    { id: 2, type: 'depense', title: 'Prestataire ménage + draps', amount: 65, category: 'Ménage & Blanchisserie', brand: '', date: '2026-07-05' },
    { id: 3, type: 'gain', title: 'Réservation Week-end', amount: 230, category: 'Réservation Booking', brand: '', date: '2026-07-18' },
    { id: 4, type: 'depense', title: 'Facture Électricité', amount: 58, category: 'Électricité / Eau / Gaz', brand: '', date: '2026-07-25' },
    { id: 5, type: 'gain', title: 'Semaine Août - Couple', amount: 690, category: 'Réservation Airbnb', brand: '', date: '2026-08-08' },
    { id: 6, type: 'depense', title: 'Kit café, savons & accueil', amount: 34, category: 'Consommables & Accueil', brand: '', date: '2026-08-10' },
    { id: 7, type: 'gain', title: 'Séjour 6 nuits', amount: 580, category: 'Réservation Directe', brand: '', date: '2026-08-22' },
    { id: 8, type: 'depense', title: 'Remplacement grille-pain', amount: 45, category: 'Entretien & Réparations', brand: '', date: '2026-08-24' },
    { id: 9, type: 'gain', title: 'Séjour Septembre (4 nuits)', amount: 340, category: 'Réservation Airbnb', brand: '', date: '2026-09-12' },
    { id: 10, type: 'depense', title: 'Box Fibre Internet', amount: 32, category: 'Internet & Abonnements', brand: '', date: '2026-09-15' },
    { id: 11, type: 'gain', title: 'Week-end prolongé', amount: 280, category: 'Réservation Booking', brand: '', date: '2026-10-10' },
    { id: 12, type: 'depense', title: 'Ménage fin de séjour', amount: 55, category: 'Ménage & Blanchisserie', brand: '', date: '2026-10-12' }
];

// État de l'application
let transactions = JSON.parse(localStorage.getItem('airbnb_transactions')) || [...DEMO_DATA];
let brands = JSON.parse(localStorage.getItem('airbnb_brands')) || [];
let lineChartInstance = null;
let pieChartInstance = null;
let candlestickChartInstance = null;

// Initialisation au chargement
document.addEventListener('DOMContentLoaded', () => {
    initDateHeader();
    initNavigation();
    initDataTransfer();
    initModal();
    initFilters();
    refreshApp();
});

// Afficher la date du jour
function initDateHeader() {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('currentDate').textContent = new Date().toLocaleDateString('fr-FR', options);
}

// Gestion de la navigation fluide entre pages
function initNavigation() {
    const navButtons = document.querySelectorAll('.nav-item');
    const pages = document.querySelectorAll('.page-view');

    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');

            navButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            pages.forEach(page => {
                page.classList.remove('active');
                if (page.id === targetId) {
                    page.classList.add('active');
                }
            });

            if (targetId === 'dashboard') {
                renderCharts();
                renderTopBrandCard();
            }
        });
    });
}

// Export et Import des données JSON
function initDataTransfer() {
    const exportBtn = document.getElementById('exportDataBtn');
    const importBtn = document.getElementById('importDataBtn');
    const fileInput = document.getElementById('importFileInput');

    exportBtn.addEventListener('click', () => {
        const payload = {
            version: 1,
            exportedAt: new Date().toISOString(),
            transactions,
            brands
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const dateStamp = new Date().toISOString().slice(0, 10);

        const link = document.createElement('a');
        link.href = url;
        link.download = `locastats-donnees-${dateStamp}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    });

    importBtn.addEventListener('click', () => {
        fileInput.value = '';
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                const importedTransactions = Array.isArray(parsed)
                    ? parsed
                    : (Array.isArray(parsed.transactions) ? parsed.transactions : null);

                if (!importedTransactions) {
                    alert('Fichier invalide : aucune liste de transactions trouvée.');
                    return;
                }

                const normalizedTransactions = importedTransactions
                    .filter(item => item && typeof item === 'object')
                    .map((item, idx) => ({
                        id: item.id ?? (Date.now() + idx),
                        type: item.type === 'depense' ? 'depense' : 'gain',
                        title: String(item.title || '').trim() || 'Opération importée',
                        amount: Math.max(0, parseFloat(item.amount) || 0),
                        category: String(item.category || 'Autre revenu'),
                        brand: String(item.brand || '').trim(),
                        date: String(item.date || new Date().toISOString().slice(0, 10))
                    }));

                const brandSet = new Set(
                    Array.isArray(parsed.brands)
                        ? parsed.brands.map(b => String(b).trim()).filter(Boolean)
                        : []
                );
                normalizedTransactions.forEach(t => {
                    if (t.brand) brandSet.add(t.brand);
                });

                transactions = normalizedTransactions;
                brands = [...brandSet].sort((a, b) => a.localeCompare(b, 'fr'));
                saveData();
                refreshApp();
                alert('Données importées avec succès.');
            } catch (err) {
                alert('Impossible de lire ce fichier. Vérifiez qu\'il s\'agit d\'un export JSON valide.');
            }
        };
        reader.readAsText(file);
    });
}

// Ouverture de la popup en mode création ou modification
function openTransactionModal(transaction = null) {
    const modal = document.getElementById('transactionModal');
    const form = document.getElementById('transactionForm');
    const modalTitle = document.getElementById('modalTitle');
    const submitBtn = document.getElementById('submitModalBtn');
    const editingIdInput = document.getElementById('editingId');

    form.reset();
    document.getElementById('newBrandInput').value = '';

    if (transaction) {
        modalTitle.textContent = 'Modifier l\'opération';
        submitBtn.textContent = 'Mettre à jour';
        editingIdInput.value = transaction.id;

        if (transaction.type === 'depense') {
            document.getElementById('typeDepense').checked = true;
        } else {
            document.getElementById('typeGain').checked = true;
        }

        updateCategoryOptions(transaction.type, transaction.category);
        populateBrandSelect(transaction.brand || '');
        document.getElementById('titleInput').value = transaction.title;
        document.getElementById('amountInput').value = transaction.amount;
        document.getElementById('dateInput').value = transaction.date;
    } else {
        modalTitle.textContent = 'Nouvelle opération';
        submitBtn.textContent = 'Enregistrer';
        editingIdInput.value = '';
        document.getElementById('typeGain').checked = true;
        document.getElementById('dateInput').valueAsDate = new Date();
        updateCategoryOptions('gain');
        populateBrandSelect('');
    }

    modal.classList.add('open');
}

// Gestion de la Popup Modal & Formulaire
function initModal() {
    const modal = document.getElementById('transactionModal');
    const openBtn = document.getElementById('openModalBtn');
    const closeBtn = document.getElementById('closeModalBtn');
    const cancelBtn = document.getElementById('cancelModalBtn');
    const form = document.getElementById('transactionForm');
    const typeRadios = document.querySelectorAll('input[name="type"]');

    const closeModal = () => {
        modal.classList.remove('open');
        form.reset();
        document.getElementById('editingId').value = '';
    };

    openBtn.addEventListener('click', () => openTransactionModal(null));
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    // Mise à jour dynamique des catégories selon Gain ou Dépense
    typeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            updateCategoryOptions(e.target.value);
        });
    });

    // Soumission du formulaire (Création ou Modification)
    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const editingId = document.getElementById('editingId').value;
        const type = document.querySelector('input[name="type"]:checked').value;
        const title = document.getElementById('titleInput').value.trim();
        const amount = parseFloat(document.getElementById('amountInput').value);
        const date = document.getElementById('dateInput').value;
        const category = document.getElementById('categoryInput').value;
        const newBrand = document.getElementById('newBrandInput').value.trim();
        const selectedBrand = document.getElementById('brandSelect').value;

        let finalBrand = '';
        if (newBrand) {
            finalBrand = newBrand;
            if (!brands.some(b => b.toLowerCase() === newBrand.toLowerCase())) {
                brands.push(newBrand);
                brands.sort((a, b) => a.localeCompare(b, 'fr'));
            }
        } else if (selectedBrand) {
            finalBrand = selectedBrand;
        }

        if (editingId) {
            const numericId = Number(editingId);
            transactions = transactions.map(t => t.id === numericId ? {
                ...t,
                type,
                title,
                amount,
                date,
                category,
                brand: finalBrand
            } : t);
        } else {
            const newTransaction = {
                id: Date.now(),
                type,
                title,
                amount,
                date,
                category,
                brand: finalBrand
            };
            transactions.push(newTransaction);
        }

        saveData();
        refreshApp();
        closeModal();
    });
}

function populateBrandSelect(selectedValue = '') {
    const select = document.getElementById('brandSelect');
    select.innerHTML = '<option value="">— Aucune enseigne —</option>';
    brands.forEach(brand => {
        const option = document.createElement('option');
        option.value = brand;
        option.textContent = brand;
        select.appendChild(option);
    });
    select.value = selectedValue;
}

function updateCategoryOptions(type, selectedCategory = '') {
    const select = document.getElementById('categoryInput');
    select.innerHTML = '';
    const list = CATEGORIES[type] || [];
    list.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        select.appendChild(option);
    });
    if (selectedCategory && list.includes(selectedCategory)) {
        select.value = selectedCategory;
    }
}

// Sauvegarde LocalStorage
function saveData() {
    localStorage.setItem('airbnb_transactions', JSON.stringify(transactions));
    localStorage.setItem('airbnb_brands', JSON.stringify(brands));
}

// Rafraîchissement global
function refreshApp() {
    updateKPIs();
    populateFilterCategories();
    populateBrandSelect();
    renderTable();
    renderCharts();
    renderTopBrandCard();
}

// Formatage Monétaire
function formatEuro(val) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(val);
}

// Mise à jour des cartes KPI
function updateKPIs() {
    const totalIncome = transactions
        .filter(t => t.type === 'gain')
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
        .filter(t => t.type === 'depense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    document.getElementById('kpiIncome').textContent = formatEuro(totalIncome);
    document.getElementById('kpiExpense').textContent = formatEuro(totalExpense);
    
    const balanceEl = document.getElementById('kpiBalance');
    balanceEl.textContent = formatEuro(balance);
    balanceEl.style.color = balance >= 0 ? 'var(--gain)' : 'var(--depense)';
}

// ================= CARD ENSEIGNE MAX DÉPENSES =================
function renderTopBrandCard() {
    const container = document.getElementById('topBrandContent');
    const brandExpenses = {};

    transactions
        .filter(t => t.type === 'depense' && t.brand && t.brand.trim() !== '')
        .forEach(t => {
            const name = t.brand.trim();
            brandExpenses[name] = (brandExpenses[name] || 0) + t.amount;
        });

    const entries = Object.entries(brandExpenses).sort((a, b) => b[1] - a[1]);

    if (entries.length === 0) {
        container.innerHTML = `
            <div class="top-brand-highlight">
                <div class="top-brand-icon"><i class="fa-solid fa-store"></i></div>
                <div>
                    <div class="top-brand-name">Aucune enseigne enregistrée sur les dépenses</div>
                    <div class="top-brand-sub">Ajoutez une enseigne lors de la création d'une dépense pour voir le classement.</div>
                </div>
            </div>
        `;
        return;
    }

    const [topName, topAmount] = entries[0];
    const count = transactions.filter(t => t.type === 'depense' && t.brand === topName).length;

    container.innerHTML = `
        <div class="top-brand-highlight">
            <div class="top-brand-icon"><i class="fa-solid fa-store"></i></div>
            <div>
                <div class="top-brand-name">${topName}</div>
                <div class="top-brand-sub">${count} dépense${count > 1 ? 's' : ''} enregistrée${count > 1 ? 's' : ''}</div>
            </div>
        </div>
        <div class="top-brand-amount">${formatEuro(topAmount)}</div>
    `;
}

// ================= TABLEAU COMPTABILITÉ =================
function initFilters() {
    document.getElementById('filterType').addEventListener('change', renderTable);
    document.getElementById('filterCategory').addEventListener('change', renderTable);
}

function populateFilterCategories() {
    const select = document.getElementById('filterCategory');
    const currentVal = select.value;
    const allCats = [...new Set(transactions.map(t => t.category))];

    select.innerHTML = '<option value="all">Toutes les catégories</option>';
    allCats.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        select.appendChild(opt);
    });
    select.value = allCats.includes(currentVal) ? currentVal : 'all';
}

function renderTable() {
    const tbody = document.getElementById('transactionsTableBody');
    const emptyState = document.getElementById('emptyState');
    const typeFilter = document.getElementById('filterType').value;
    const catFilter = document.getElementById('filterCategory').value;

    // Tri chronologique décroissant
    const filtered = transactions
        .filter(t => (typeFilter === 'all' || t.type === typeFilter))
        .filter(t => (catFilter === 'all' || t.category === catFilter))
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    tbody.innerHTML = '';

    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
        return;
    } else {
        emptyState.classList.add('hidden');
    }

    filtered.forEach(t => {
        const tr = document.createElement('tr');
        const formattedDate = new Date(t.date).toLocaleDateString('fr-FR');
        const isGain = t.type === 'gain';

        tr.innerHTML = `
            <td>${formattedDate}</td>
            <td><strong>${t.title}</strong></td>
            <td><span class="cat-badge">${t.category}</span></td>
            <td><span class="brand-label">${t.brand ? t.brand : '—'}</span></td>
            <td class="text-right ${isGain ? 'amount-gain' : 'amount-depense'}">
                ${isGain ? '+' : '-'} ${formatEuro(t.amount)}
            </td>
            <td class="text-center">
                <div class="action-buttons">
                    <button class="btn-edit" onclick="editTransaction(${t.id})" title="Modifier">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button class="btn-delete" onclick="deleteTransaction(${t.id})" title="Supprimer">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

window.editTransaction = function(id) {
    const item = transactions.find(t => t.id === id);
    if (item) {
        openTransactionModal(item);
    }
};

window.deleteTransaction = function(id) {
    transactions = transactions.filter(t => t.id !== id);
    saveData();
    refreshApp();
};

// ================= GRAPHIQUES (CHART.JS) =================
function renderCharts() {
    // Regroupement par mois (YYYY-MM)
    const monthlyMap = {};
    transactions.forEach(t => {
        const monthKey = t.date.substring(0, 7);
        if (!monthlyMap[monthKey]) {
            monthlyMap[monthKey] = { gain: 0, depense: 0 };
        }
        monthlyMap[monthKey][t.type] += t.amount;
    });

    const sortedMonths = Object.keys(monthlyMap).sort();
    const labels = sortedMonths.map(m => {
        const [year, month] = m.split('-');
        return new Date(year, month - 1).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
    });

    const gainsData = sortedMonths.map(m => monthlyMap[m].gain);
    const depensesData = sortedMonths.map(m => monthlyMap[m].depense);

    // 1. Graphique en Courbes (Gains vs Dépenses)
    const ctxLine = document.getElementById('lineChart').getContext('2d');
    if (lineChartInstance) lineChartInstance.destroy();

    lineChartInstance = new Chart(ctxLine, {
        type: 'line',
        data: {
            labels,
            datasets: [
                {
                    label: 'Gains (€)',
                    data: gainsData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 5,
                    pointHoverRadius: 7
                },
                {
                    label: 'Dépenses (€)',
                    data: depensesData,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.08)',
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 5,
                    pointHoverRadius: 7
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'top' } },
            scales: {
                y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                x: { grid: { display: false } }
            }
        }
    });

    // 2. Graphique Camembert (Répartition des Dépenses)
    const expenseByCat = {};
    transactions
        .filter(t => t.type === 'depense')
        .forEach(t => {
            expenseByCat[t.category] = (expenseByCat[t.category] || 0) + t.amount;
        });

    const ctxPie = document.getElementById('pieChart').getContext('2d');
    if (pieChartInstance) pieChartInstance.destroy();

    pieChartInstance = new Chart(ctxPie, {
        type: 'doughnut',
        data: {
            labels: Object.keys(expenseByCat),
            datasets: [{
                data: Object.values(expenseByCat),
                backgroundColor: [
                    '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#64748b'
                ],
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '62%',
            plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } }
            }
        }
    });

    // 3. Graphique Chandelles / Floating Bars (Plage Dépenses -> Gains + Marge Nette)
    const candleRanges = sortedMonths.map(m => [monthlyMap[m].depense, monthlyMap[m].gain]);
    const candleColors = sortedMonths.map(m => 
        monthlyMap[m].gain >= monthlyMap[m].depense ? 'rgba(16, 185, 129, 0.85)' : 'rgba(239, 68, 68, 0.85)'
    );
    const netLine = sortedMonths.map(m => monthlyMap[m].gain - monthlyMap[m].depense);

    const ctxCandle = document.getElementById('candlestickChart').getContext('2d');
    if (candlestickChartInstance) candlestickChartInstance.destroy();

    candlestickChartInstance = new Chart(ctxCandle, {
        data: {
            labels,
            datasets: [
                {
                    type: 'bar',
                    label: 'Corps de chandelle (Dépenses → Gains)',
                    data: candleRanges,
                    backgroundColor: candleColors,
                    borderRadius: 8,
                    barPercentage: 0.35
                },
                {
                    type: 'line',
                    label: 'Bénéfice Net (€)',
                    data: netLine,
                    borderColor: '#2563eb',
                    backgroundColor: '#2563eb',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    tension: 0.3,
                    pointRadius: 5
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(ctx) {
                            if (ctx.dataset.type === 'bar') {
                                const [dep, gain] = ctx.raw;
                                return `Dépenses: ${dep}€ | Gains: ${gain}€ (Net: ${gain - dep}€)`;
                            }
                            return `Bénéfice Net: ${ctx.raw}€`;
                        }
                    }
                }
            },
            scales: {
                y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
                x: { grid: { display: false } }
            }
        }
    });
}
