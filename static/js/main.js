// Global State Store
let allReleases = [];
let currentFilter = 'all';
let searchQuery = '';

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.querySelector('#refresh-btn .spinner-icon'),
    cacheTime: document.getElementById('cache-time'),
    timeline: document.getElementById('timeline'),
    mainLoader: document.getElementById('main-loader'),
    emptyState: document.getElementById('empty-state'),
    searchInput: document.getElementById('search-input'),
    clearSearch: document.getElementById('clear-search'),
    filterBtns: document.querySelectorAll('.filter-btn'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    exportCsvBtn: document.getElementById('export-csv-btn'),
    themeToggleBtn: document.getElementById('theme-toggle-btn'),
    metricTotal: document.querySelector('#metric-total .metric-value'),
    metricFeatures: document.querySelector('#metric-features .metric-value'),
    metricFixes: document.querySelector('#metric-fixes .metric-value'),
    metricChanges: document.querySelector('#metric-changes .metric-value')
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    fetchReleases();
    setupEventListeners();
});

// Event Listeners Setup
function setupEventListeners() {
    // Refresh Button Click
    elements.refreshBtn.addEventListener('click', () => {
        fetchReleases(true);
    });

    // Export CSV Click
    elements.exportCsvBtn.addEventListener('click', () => {
        exportToCsv();
    });

    // Theme Toggle Click
    elements.themeToggleBtn.addEventListener('click', () => {
        toggleTheme();
    });

    // Search Input Logic
    elements.searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        toggleClearSearchButton();
        renderReleases();
    });

    // Clear Search Click
    elements.clearSearch.addEventListener('click', () => {
        elements.searchInput.value = '';
        searchQuery = '';
        toggleClearSearchButton();
        renderReleases();
    });

    // Filter Buttons Click
    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderReleases();
        });
    });

    // Reset Filters Click
    elements.resetFiltersBtn.addEventListener('click', () => {
        // Reset Search
        elements.searchInput.value = '';
        searchQuery = '';
        toggleClearSearchButton();
        
        // Reset Filter
        elements.filterBtns.forEach(btn => {
            if (btn.dataset.filter === 'all') btn.classList.add('active');
            else btn.classList.remove('active');
        });
        currentFilter = 'all';
        
        renderReleases();
    });
}

// Show/Hide Clear Search Button
function toggleClearSearchButton() {
    if (elements.searchInput.value.length > 0) {
        elements.clearSearch.style.display = 'block';
    } else {
        elements.clearSearch.style.display = 'none';
    }
}

// Fetch Releases from Flask API
async function fetchReleases(forceRefresh = false) {
    // Start loader / spin refresh icon
    elements.mainLoader.style.display = 'flex';
    elements.timeline.style.display = 'none';
    elements.emptyState.style.display = 'none';
    elements.refreshIcon.classList.add('spin');
    elements.refreshBtn.disabled = true;
    elements.exportCsvBtn.disabled = true;

    const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch release notes.');
        
        const result = await response.json();
        
        if (result.status === 'success') {
            allReleases = result.data;
            updateCacheTime(result.last_fetched);
            calculateMetrics();
            renderReleases();
        } else {
            showErrorState(result.message || 'Unknown backend error.');
        }
    } catch (error) {
        console.error(error);
        showErrorState(error.message);
    } finally {
        // Stop loader / spin refresh icon
        elements.refreshIcon.classList.remove('spin');
        elements.refreshBtn.disabled = false;
        elements.exportCsvBtn.disabled = (allReleases.length === 0);
        elements.mainLoader.style.display = 'none';
    }
}

// Format and Display Feed Cache Timestamp
function updateCacheTime(isoString) {
    if (!isoString) {
        elements.cacheTime.innerText = 'Last updated: Unknown';
        return;
    }
    const date = new Date(isoString);
    const options = { hour: '2-digit', minute: '2-digit', second: '2-digit' };
    elements.cacheTime.innerText = `Updated: Today at ${date.toLocaleTimeString(undefined, options)}`;
}

// Calculate Dashboard Statistics/Metrics Strip
function calculateMetrics() {
    let total = 0;
    let features = 0;
    let fixes = 0;
    let changes = 0;

    allReleases.forEach(entry => {
        entry.updates.forEach(update => {
            total++;
            const type = update.type.toLowerCase();
            if (type.includes('feature')) {
                features++;
            } else if (type.includes('fix') || type.includes('defect') || type.includes('issue')) {
                fixes++;
            } else {
                changes++;
            }
        });
    });

    elements.metricTotal.innerText = total;
    elements.metricFeatures.innerText = features;
    elements.metricFixes.innerText = fixes;
    elements.metricChanges.innerText = changes;
}

// Render filtered/searched list
function renderReleases() {
    elements.timeline.innerHTML = '';
    
    let renderedCount = 0;

    allReleases.forEach(entry => {
        // Filter and Search individual updates within this entry
        const matchingUpdates = entry.updates.filter(update => {
            const typeLower = update.type.toLowerCase();
            const contentLower = update.content.toLowerCase();
            
            // 1. Category Filter Match
            let categoryMatch = false;
            if (currentFilter === 'all') {
                categoryMatch = true;
            } else if (currentFilter === 'feature' && typeLower.includes('feature')) {
                categoryMatch = true;
            } else if (currentFilter === 'changed' && typeLower.includes('change')) {
                categoryMatch = true;
            } else if (currentFilter === 'fixed' && typeLower.includes('fix')) {
                categoryMatch = true;
            } else if (currentFilter === 'deprecated' && typeLower.includes('deprecat')) {
                categoryMatch = true;
            }
            
            // 2. Search Query Match
            let searchMatch = true;
            if (searchQuery) {
                searchMatch = contentLower.includes(searchQuery) || typeLower.includes(searchQuery) || entry.date.toLowerCase().includes(searchQuery);
            }
            
            return categoryMatch && searchMatch;
        });

        if (matchingUpdates.length > 0) {
            renderedCount += matchingUpdates.length;

            // Create timeline group
            const groupEl = document.createElement('div');
            groupEl.className = 'timeline-group';

            // Create marker elements
            const markerEl = document.createElement('div');
            markerEl.className = 'timeline-date-marker';
            markerEl.innerHTML = `
                <div class="timeline-dot"></div>
                <div class="timeline-date-text">${entry.date}</div>
            `;
            groupEl.appendChild(markerEl);

            // Create cards container
            const cardsContainer = document.createElement('div');
            cardsContainer.className = 'timeline-cards';

            // Add each matching update card
            matchingUpdates.forEach(update => {
                const cardEl = document.createElement('article');
                cardEl.className = 'update-card';

                // Determine tag class
                const typeLower = update.type.toLowerCase();
                let tagClass = 'general';
                if (typeLower.includes('feature')) tagClass = 'feature';
                else if (typeLower.includes('change')) tagClass = 'changed';
                else if (typeLower.includes('fix')) tagClass = 'fixed';
                else if (typeLower.includes('deprecat')) tagClass = 'deprecated';

                cardEl.innerHTML = `
                    <div class="card-header">
                        <span class="category-tag ${tagClass}">${update.type}</span>
                        <button class="copy-card-btn" title="Copy Content" onclick="copyCardText(this)">
                            <i class="fa-regular fa-copy"></i>
                        </button>
                    </div>
                    <div class="card-content">
                        ${update.content}
                    </div>
                `;
                cardsContainer.appendChild(cardEl);
            });

            groupEl.appendChild(cardsContainer);
            elements.timeline.appendChild(groupEl);
        }
    });

    if (renderedCount === 0) {
        elements.timeline.style.display = 'none';
        elements.emptyState.style.display = 'flex';
    } else {
        elements.emptyState.style.display = 'none';
        elements.timeline.style.display = 'block';
    }
}

// Display error message visual layout
function showErrorState(message) {
    elements.timeline.innerHTML = '';
    elements.timeline.style.display = 'none';
    elements.emptyState.style.display = 'flex';
    
    const icon = elements.emptyState.querySelector('.empty-icon');
    const heading = elements.emptyState.querySelector('h3');
    const paragraph = elements.emptyState.querySelector('p');
    
    icon.className = 'fa-solid fa-triangle-exclamation empty-icon';
    icon.style.color = '#ef4444';
    heading.innerText = 'Failed to Load Updates';
    paragraph.innerText = message || 'An error occurred while communicating with the server.';
}

// Copy Card Text to Clipboard
window.copyCardText = function(btn) {
    const card = btn.closest('.update-card');
    const contentEl = card.querySelector('.card-content');
    const text = contentEl.innerText.trim();
    
    navigator.clipboard.writeText(text).then(() => {
        const icon = btn.querySelector('i');
        icon.className = 'fa-solid fa-check';
        btn.classList.add('copied');
        
        setTimeout(() => {
            icon.className = 'fa-regular fa-copy';
            btn.classList.remove('copied');
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy text: ', err);
    });
};

// Filter updates helper for CSV Export
function getFilteredUpdates() {
    const matched = [];
    allReleases.forEach(entry => {
        entry.updates.forEach(update => {
            const typeLower = update.type.toLowerCase();
            const contentLower = update.content.toLowerCase();
            
            let categoryMatch = false;
            if (currentFilter === 'all') categoryMatch = true;
            else if (currentFilter === 'feature' && typeLower.includes('feature')) categoryMatch = true;
            else if (currentFilter === 'changed' && typeLower.includes('change')) categoryMatch = true;
            else if (currentFilter === 'fixed' && typeLower.includes('fix')) categoryMatch = true;
            else if (currentFilter === 'deprecated' && typeLower.includes('deprecat')) categoryMatch = true;
            
            let searchMatch = true;
            if (searchQuery) {
                searchMatch = contentLower.includes(searchQuery) || typeLower.includes(searchQuery) || entry.date.toLowerCase().includes(searchQuery);
            }
            
            if (categoryMatch && searchMatch) {
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = update.content;
                const plainContent = tempDiv.innerText || tempDiv.textContent || '';
                
                matched.push({
                    date: entry.date,
                    type: update.type,
                    content: plainContent.trim()
                });
            }
        });
    });
    return matched;
}

// Export matched entries to CSV
function exportToCsv() {
    const dataToExport = getFilteredUpdates();
    if (dataToExport.length === 0) return;
    
    let csvContent = 'Date,Type,Details\n';
    
    dataToExport.forEach(row => {
        const escapedDate = `"${row.date.replace(/"/g, '""')}"`;
        const escapedType = `"${row.type.replace(/"/g, '""')}"`;
        const escapedContent = `"${row.content.replace(/"/g, '""')}"`;
        csvContent += `${escapedDate},${escapedType},${escapedContent}\n`;
    });
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const timestamp = new Date().toISOString().slice(0, 10);
    link.setAttribute('href', url);
    link.setAttribute('download', `bigquery_release_notes_${currentFilter}_${timestamp}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Initialize Theme from LocalStorage
function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
        const icon = elements.themeToggleBtn.querySelector('i');
        icon.className = 'fa-solid fa-sun';
    }
}

// Toggle light/dark theme preference
function toggleTheme() {
    const isLight = document.body.classList.toggle('light-theme');
    const icon = elements.themeToggleBtn.querySelector('i');
    
    if (isLight) {
        icon.className = 'fa-solid fa-sun';
        localStorage.setItem('theme', 'light');
    } else {
        icon.className = 'fa-solid fa-moon';
        localStorage.setItem('theme', 'dark');
    }
}

