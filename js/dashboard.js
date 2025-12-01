// Chart
let transactionChart = null;

// Load dashboard data
async function loadDashboardData() {
    try {
        // Get current month and year
        const now = new Date();
        const month = now.getMonth() + 1;
        const year = now.getFullYear();
        
        // Calculate the last day of the current month
        const lastDayOfMonth = new Date(year, month, 0).getDate();
        
        // Get total income and expense for the current month
        const { data: incomeData, error: incomeError } = await supabase
            .from('transactions')
            .select('amount')
            .eq('type', 'income')
            .eq('user_id', currentUser.id)
            .gte('date', `${year}-${month.toString().padStart(2, '0')}-01`)
            .lte('date', `${year}-${month.toString().padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`);
        
        if (incomeError) throw incomeError;
        
        const { data: expenseData, error: expenseError } = await supabase
            .from('transactions')
            .select('amount')
            .eq('type', 'expense')
            .eq('user_id', currentUser.id)
            .gte('date', `${year}-${month.toString().padStart(2, '0')}-01`)
            .lte('date', `${year}-${month.toString().padStart(2, '0')}-${lastDayOfMonth.toString().padStart(2, '0')}`);
        
        if (expenseError) throw expenseError;
        
        // Calculate totals
        const totalIncome = incomeData.reduce((sum, item) => sum + item.amount, 0);
        const totalExpense = expenseData.reduce((sum, item) => sum + item.amount, 0);
        
        // Update UI
        if (document.getElementById('totalIncome')) {
            document.getElementById('totalIncome').textContent = formatCurrency(totalIncome);
        }
        if (document.getElementById('totalExpense')) {
            document.getElementById('totalExpense').textContent = formatCurrency(totalExpense);
        }
        
        // Load chart data
        loadChartData();
        
        // Load recent transactions
        loadRecentTransactions();
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        showToast('Gagal memuat data dashboard', 'error');
    }
}

// Load chart data
async function loadChartData() {
    try {
        // Get transactions for the last 7 days
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - 6);
        
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('user_id', currentUser.id)
            .gte('date', startDate.toISOString().split('T')[0])
            .lte('date', endDate.toISOString().split('T')[0])
            .order('date');
        
        if (error) throw error;
        
        // Prepare data for the chart
        const labels = [];
        const incomeData = [];
        const expenseData = [];
        
        // Initialize data for each day
        for (let i = 0; i < 7; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            const dateStr = date.toISOString().split('T')[0];
            
            labels.push(formatDate(date, 'short'));
            incomeData.push(0);
            expenseData.push(0);
            
            // Find transactions for this day
            const dayTransactions = data.filter(t => t.date === dateStr);
            dayTransactions.forEach(transaction => {
                if (transaction.type === 'income') {
                    incomeData[i] += transaction.amount;
                } else {
                    expenseData[i] += transaction.amount;
                }
            });
        }
        
        // Create or update the chart
        const ctx = document.getElementById('transactionChart');
        if (ctx) {
            const chartCtx = ctx.getContext('2d');
            
            if (transactionChart) {
                transactionChart.destroy();
            }
            
            transactionChart = new Chart(chartCtx, {
                type: 'line',
                data: {
                    labels,
                    datasets: [
                        {
                            label: 'Pemasukan',
                            data: incomeData,
                            borderColor: '#10b981',
                            backgroundColor: 'rgba(16, 185, 129, 0.1)',
                            tension: 0.3,
                            fill: true
                        },
                        {
                            label: 'Pengeluaran',
                            data: expenseData,
                            borderColor: '#ef4444',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            tension: 0.3,
                            fill: true
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: {
                                color: '#e2e8f0'
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                color: '#94a3b8',
                                callback: function(value) {
                                    return formatCurrency(value, 'short');
                                }
                            },
                            grid: {
                                color: '#334155'
                            }
                        },
                        x: {
                            ticks: {
                                color: '#94a3b8'
                            },
                            grid: {
                                color: '#334155'
                            }
                        }
                    }
                }
            });
        }
    } catch (error) {
        console.error('Error loading chart data:', error);
    }
}

// Load recent transactions
async function loadRecentTransactions() {
    try {
        const { data, error } = await supabase
            .from('transactions')
            .select(`
                *,
                categories(name)
            `)
            .eq('user_id', currentUser.id)
            .order('date', { ascending: false })
            .limit(5);
        
        if (error) throw error;
        
        const container = document.getElementById('recentTransactionsList');
        if (container) {
            container.innerHTML = '';
            
            if (data.length === 0) {
                container.innerHTML = '<p class="text-center text-slate-400 py-4">Belum ada transaksi</p>';
                return;
            }
            
            data.forEach(transaction => {
                const item = createTransactionSummary(transaction);
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading recent transactions:', error);
        showToast('Gagal memuat transaksi terbaru', 'error');
    }
}

// Create transaction summary element for dashboard
function createTransactionSummary(transaction) {
    const item = document.createElement('div');
    
    const isIncome = transaction.type === 'income';
    const typeText = isIncome ? 'Pemasukan' : 'Pengeluaran';
    const icon = isIncome ? 'fa-arrow-up' : 'fa-arrow-down';
    const colorClass = isIncome ? 'income' : 'expense';
    
    item.className = `transaction-summary ${colorClass}`;
    item.innerHTML = `
        <div class="flex justify-between items-center">
            <div>
                <p class="font-medium text-sm">${typeText}</p>
                <p class="text-xs text-slate-400">${formatDate(transaction.date)}</p>
            </div>
            <div class="text-right">
                <p class="font-bold">${formatCurrency(transaction.amount)}</p>
            </div>
        </div>
    `;
    
    // Add click event to navigate to transactions page
    item.addEventListener('click', () => {
        showScreen('transactions');
        // Scroll to the specific transaction in the transactions list
        setTimeout(() => {
            const transactionElement = document.querySelector(`[data-transaction-id="${transaction.id}"]`);
            if (transactionElement) {
                transactionElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                // Highlight the transaction temporarily
                transactionElement.classList.add('ring-2', 'ring-blue-500');
                setTimeout(() => {
                    transactionElement.classList.remove('ring-2', 'ring-blue-500');
                }, 2000);
            }
        }, 300);
    });
    
    return item;
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    // Add event listener to view all transactions button
    const viewAllBtn = document.getElementById('viewAllTransactions');
    if (viewAllBtn) {
        viewAllBtn.addEventListener('click', () => showScreen('transactions'));
    }
});