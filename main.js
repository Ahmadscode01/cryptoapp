document.addEventListener('DOMContentLoaded', function() {
            // Elements
            const cryptoContainer = document.getElementById('cryptoContainer');
            const loadingState = document.getElementById('loadingState');
            const searchInput = document.getElementById('searchInput');
            const refreshBtn = document.getElementById('refreshBtn');
            const sortByNameBtn = document.getElementById('sortByName');
            const sortByChangeBtn = document.getElementById('sortByChange');
            const showPositiveBtn = document.getElementById('showPositive');
            const feelingStats = document.getElementById('feelingStats');
            const lastUpdated = document.getElementById('lastUpdated');
            
            // State
            let cryptoData = [];
            let filteredData = [];
            let currentSort = 'market_cap';
            let showOnlyPositive = false;
            
            // Color classes for crypto avatars
            const colorClasses = ['color-1', 'color-2', 'color-3', 'color-4', 'color-5', 'color-6'];
            
            // Initialize
            init();
            
            function init() {
                fetchCryptoData();
                
                // Event listeners
                searchInput.addEventListener('input', filterCryptoData);
                refreshBtn.addEventListener('click', fetchCryptoData);
                sortByNameBtn.addEventListener('click', () => sortCryptoData('name'));
                sortByChangeBtn.addEventListener('click', () => sortCryptoData('price_change_percentage_24h'));
                showPositiveBtn.addEventListener('click', togglePositiveFilter);
                
                // Set up auto-refresh every 2 minutes
                setInterval(fetchCryptoData, 120000);
            }
            
            // Fetch crypto data from CoinGecko API
            async function fetchCryptoData() {
                try {
                    showLoading();
                    
                    // Fetch global market data
                    const globalResponse = await fetch('https://api.coingecko.com/api/v3/global');
                    const globalData = await globalResponse.json();
                    
                    // Update global stats
                    updateFeelingStats(globalData.data);
                    
                    // Fetch cryptocurrency data
                    const cryptoResponse = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=30&page=1&sparkline=false');
                    cryptoData = await cryptoResponse.json();
                    
                    // Process and display data
                    filteredData = [...cryptoData];
                    renderCryptoCards();
                    
                    // Update last updated time
                    updateLastUpdated();
                    
                    hideLoading();
                } catch (error) {
                    console.error('Error fetching crypto data:', error);
                    hideLoading();
                    showError('Unable to connect to markets. Please check your connection and try again.');
                }
            }
            
            // Update human feeling stats
            function updateFeelingStats(globalData) {
                const statsHTML = `
                    <div class="feeling-card">
                        <div class="feeling-icon earth">
                            <i class="fas fa-globe-americas"></i>
                        </div>
                        <div class="feeling-value">$${formatLargeNumber(globalData.total_market_cap.usd)}</div>
                        <div class="feeling-label">Total Market Value</div>
                    </div>
                    <div class="feeling-card">
                        <div class="feeling-icon sky">
                            <i class="fas fa-hand-holding-usd"></i>
                        </div>
                        <div class="feeling-value">$${formatLargeNumber(globalData.total_volume.usd)}</div>
                        <div class="feeling-label">24h Trading Volume</div>
                    </div>
                    <div class="feeling-card">
                        <div class="feeling-icon sage">
                            <i class="fas fa-chart-pie"></i>
                        </div>
                        <div class="feeling-value">${globalData.market_cap_percentage.btc.toFixed(1)}%</div>
                        <div class="feeling-label">Bitcoin Dominance</div>
                    </div>
                    <div class="feeling-card">
                        <div class="feeling-icon clay">
                            <i class="fas fa-heartbeat"></i>
                        </div>
                        <div class="feeling-value">${globalData.active_cryptocurrencies}</div>
                        <div class="feeling-label">Active Cryptocurrencies</div>
                    </div>
                `;
                
                feelingStats.innerHTML = statsHTML;
            }
            
            // Render crypto cards
            function renderCryptoCards() {
                // Apply filters
                let displayData = showOnlyPositive 
                    ? filteredData.filter(crypto => crypto.price_change_percentage_24h > 0)
                    : filteredData;
                
                // Apply sorting
                displayData = sortData(displayData, currentSort);
                
                // Generate HTML
                let cardsHTML = '';
                
                displayData.forEach((crypto, index) => {
                    const changeClass = crypto.price_change_percentage_24h >= 0 ? 'positive' : 'negative';
                    const changeIcon = crypto.price_change_percentage_24h >= 0 ? 'fa-arrow-up' : 'fa-arrow-down';
                    const borderClass = index % 3 === 0 ? 'clay-border' : (index % 3 === 1 ? 'sunlight-border' : '');
                    
                    // Determine avatar class
                    let avatarClass = 'other';
                    if (crypto.symbol.toLowerCase() === 'btc') avatarClass = 'btc';
                    else if (crypto.symbol.toLowerCase() === 'eth') avatarClass = 'eth';
                    
                    // Get color class for avatar
                    const colorClass = colorClasses[index % colorClasses.length];
                    
                    cardsHTML += `
                        <div class="col-lg-6 col-xl-4 mb-4">
                            <div class="crypto-human-card ${borderClass}">
                                <div class="crypto-avatar ${avatarClass} ${colorClass}">
                                    ${crypto.symbol.substring(0, 3).toUpperCase()}
                                </div>
                                <div class="crypto-info">
                                    <div class="crypto-name">${crypto.name}</div>
                                    <div class="crypto-symbol">${crypto.symbol.toUpperCase()}</div>
                                    <div class="crypto-price">$${crypto.current_price.toLocaleString()}</div>
                                    <div class="human-change ${changeClass}">
                                        <i class="fas ${changeIcon} me-1"></i>
                                        ${Math.abs(crypto.price_change_percentage_24h).toFixed(2)}%
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                });
                
                cryptoContainer.innerHTML = cardsHTML;
                
                // Update button states
                updateButtonStates();
            }
            
            // Filter crypto data based on search input
            function filterCryptoData() {
                const searchTerm = searchInput.value.toLowerCase().trim();
                
                if (searchTerm === '') {
                    filteredData = [...cryptoData];
                } else {
                    filteredData = cryptoData.filter(crypto => 
                        crypto.name.toLowerCase().includes(searchTerm) || 
                        crypto.symbol.toLowerCase().includes(searchTerm)
                    );
                }
                
                renderCryptoCards();
            }
            
            // Sort crypto data
            function sortCryptoData(sortBy) {
                currentSort = sortBy;
                renderCryptoCards();
            }
            
            // Sort helper function
            function sortData(data, sortBy) {
                const sortedData = [...data];
                
                if (sortBy === 'name') {
                    sortedData.sort((a, b) => a.name.localeCompare(b.name));
                } else if (sortBy === 'price_change_percentage_24h') {
                    sortedData.sort((a, b) => b.price_change_percentage_24h - a.price_change_percentage_24h);
                } else {
                    // Default: sort by market cap
                    sortedData.sort((a, b) => b.market_cap - a.market_cap);
                }
                
                return sortedData;
            }
            
            // Toggle positive filter
            function togglePositiveFilter() {
                showOnlyPositive = !showOnlyPositive;
                renderCryptoCards();
            }
            
            // Update button states
            function updateButtonStates() {
                // Update positive filter button
                if (showOnlyPositive) {
                    showPositiveBtn.innerHTML = '<i class="fas fa-smile-beam"></i> Show All Movers';
                    showPositiveBtn.classList.add('primary');
                    showPositiveBtn.classList.remove('secondary');
                } else {
                    showPositiveBtn.innerHTML = '<i class="fas fa-smile"></i> Show Positive Movers';
                    showPositiveBtn.classList.remove('primary');
                    showPositiveBtn.classList.add('secondary');
                }
                
                // Update sort buttons
                document.querySelectorAll('.human-btn.secondary').forEach(btn => {
                    btn.classList.remove('primary');
                    btn.classList.add('secondary');
                });
                
                if (currentSort === 'name') {
                    sortByNameBtn.classList.remove('secondary');
                    sortByNameBtn.classList.add('primary');
                } else if (currentSort === 'price_change_percentage_24h') {
                    sortByChangeBtn.classList.remove('secondary');
                    sortByChangeBtn.classList.add('primary');
                }
            }
            
            // Format large numbers
            function formatLargeNumber(num) {
                if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
                if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
                if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
                if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
                return num.toFixed(2);
            }
            
            // Update last updated time
            function updateLastUpdated() {
                const now = new Date();
                const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                const dateString = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
                lastUpdated.innerHTML = `Last updated: ${timeString} on ${dateString}`;
            }
            
            // Show loading state
            function showLoading() {
                loadingState.style.display = 'flex';
                cryptoContainer.style.display = 'none';
            }
            
            // Hide loading state
            function hideLoading() {
                loadingState.style.display = 'none';
                cryptoContainer.style.display = 'flex';
            }
            
            // Show error message
            function showError(message) {
                cryptoContainer.innerHTML = `
                    <div class="col-12">
                        <div class="human-message">
                            <h3><i class="fas fa-exclamation-triangle me-2"></i> Connection Issue</h3>
                            <p>${message}</p>
                            <button class="human-btn primary mt-3" onclick="location.reload()">
                                <i class="fas fa-redo"></i> Try Again
                            </button>
                        </div>
                    </div>
                `;
                cryptoContainer.style.display = 'block';
            }
        });