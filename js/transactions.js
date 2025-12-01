// Transaction Modal
const transactionModal = document.getElementById('transactionModal');
const addTransactionBtn = document.getElementById('addTransactionBtn');
const cancelTransactionBtn = document.getElementById('cancelTransactionBtn');
const incomeTypeBtn = document.getElementById('incomeTypeBtn');
const expenseTypeBtn = document.getElementById('expenseTypeBtn');
const transactionType = document.getElementById('transactionType');
const incomeForm = document.getElementById('incomeForm');
const expenseForm = document.getElementById('expenseForm');

// Load transactions
async function loadTransactions(filter = 'all') {
    try {
        let query = supabase
            .from('transactions')
            .select(`
                *,
                categories(name)
            `)
            .eq('user_id', currentUser.id)
            .order('created_at', { ascending: false });
        
        if (filter !== 'all') {
            query = query.eq('type', filter);
        }
        
        const { data, error } = await query;
        
        if (error) throw error;
        
        const container = document.getElementById('transactionsList');
        if (container) {
            container.innerHTML = '';
            
            if (data.length === 0) {
                container.innerHTML = '<p class="text-center text-slate-400 py-4">Belum ada transaksi</p>';
                return;
            }
            
            data.forEach(transaction => {
                const item = createTransactionItem(transaction, true);
                container.appendChild(item);
            });
        }
    } catch (error) {
        console.error('Error loading transactions:', error);
        showToast('Gagal memuat transaksi', 'error');
    }
}

// Create transaction item element
function createTransactionItem(transaction, showActions = false) {
    const item = document.createElement('div');
    item.className = 'bg-slate-800 rounded-lg p-4';
    item.setAttribute('data-transaction-id', transaction.id);
    
    const isIncome = transaction.type === 'income';
    const icon = isIncome ? 'fa-arrow-up' : 'fa-arrow-down';
    const color = isIncome ? 'text-green-500' : 'text-red-500';
    const amountText = isIncome ? '+' : '-';
    
    item.innerHTML = `
        <div class="transaction-item-container">
            <div class="flex items-center">
                <div class="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center mr-3">
                    <i class="fas ${icon} ${color}"></i>
                </div>
                <div>
                    <p class="font-medium">${transaction.description || transaction.categories?.name || 'Tanpa kategori'}</p>
                    <p class="text-sm text-slate-400">${formatDate(transaction.date)}</p>
                </div>
            </div>
            <div class="transaction-item-right">
                <p class="font-bold ${color}">${amountText} ${formatCurrency(transaction.amount)}</p>
                ${showActions ? `
                    <button class="text-red-400 text-sm hover:underline mt-1" onclick="deleteTransaction('${transaction.id}')">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                ` : ''}
            </div>
        </div>
    `;
    
    return item;
}

// Delete transaction
async function deleteTransaction(transactionId) {
    if (!confirm('Apakah Anda yakin ingin menghapus transaksi ini?')) {
        return;
    }
    
    try {
        const { error } = await supabase
            .from('transactions')
            .delete()
            .eq('id', transactionId);
        
        if (error) throw error;
        
        showToast('Transaksi berhasil dihapus', 'success');
        
        // Reload transactions
        loadTransactions();
        
        // Reload dashboard data
        if (typeof loadDashboardData === 'function') {
            loadDashboardData();
        }
    } catch (error) {
        console.error('Error deleting transaction:', error);
        showToast('Gagal menghapus transaksi', 'error');
    }
}

// Filter transactions
function filterTransactions(type) {
    // Update UI
    const allTab = document.getElementById('allTab');
    const incomeTab = document.getElementById('incomeTab');
    const expenseTab = document.getElementById('expenseTab');
    
    if (allTab) {
        allTab.classList.remove('bg-blue-600', 'text-white');
        allTab.classList.add('text-slate-400');
    }
    if (incomeTab) {
        incomeTab.classList.remove('bg-blue-600', 'text-white');
        incomeTab.classList.add('text-slate-400');
    }
    if (expenseTab) {
        expenseTab.classList.remove('bg-blue-600', 'text-white');
        expenseTab.classList.add('text-slate-400');
    }
    
    if (type === 'all') {
        if (allTab) {
            allTab.classList.add('bg-blue-600', 'text-white');
            allTab.classList.remove('text-slate-400');
        }
    } else if (type === 'income') {
        if (incomeTab) {
            incomeTab.classList.add('bg-blue-600', 'text-white');
            incomeTab.classList.remove('text-slate-400');
        }
    } else if (type === 'expense') {
        if (expenseTab) {
            expenseTab.classList.add('bg-blue-600', 'text-white');
            expenseTab.classList.remove('text-slate-400');
        }
    }
    
    // Load filtered transactions
    loadTransactions(type);
}

// Transaction modal functions
async function openTransactionModal(transactionId = null) {
    // Pastikan data barang selalu segar sebelum modal dibuka
    await loadItemsData();

    // Reset modal UI
    document.getElementById('transactionModalTitle').textContent = 'Tambah Transaksi';
    resetTransactionModal();
    setTransactionType('income');
    
    transactionModal.classList.remove('hide');
}

function resetTransactionModal() {
    // Reset income form
    if (document.getElementById('transactionDate')) {
        document.getElementById('transactionDate').value = new Date().toISOString().split('T')[0];
    }
    if (document.getElementById('transactionCategory')) {
        document.getElementById('transactionCategory').value = '';
    }
    if (document.getElementById('totalAmount')) {
        document.getElementById('totalAmount').value = '';
    }
    
    // Reset income items container
    const incomeItemsContainer = document.getElementById('incomeItemsContainer');
    if (incomeItemsContainer) {
        incomeItemsContainer.innerHTML = `
        <div class="income-item-row bg-slate-700 p-3 rounded-lg">
            <div class="mb-2">
                <label class="block text-xs font-medium mb-1">Nama Barang</label>
                <div class="relative">
                    <input type="text" class="item-name-input w-full px-3 py-2 bg-slate-600 border border-slate-500 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Ketik nama barang...">
                    <div class="item-suggestions absolute z-10 w-full bg-slate-700 border border-slate-600 rounded mt-1 max-h-40 overflow-y-auto hide"></div>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block text-xs font-medium mb-1">Harga</label>
                    <div class="relative">
                        <span class="absolute left-2 top-1/2 transform -translate-y-1/2 text-slate-400 text-xs">Rp</span>
                        <input type="number" class="item-price-input w-full pl-8 pr-2 py-2 bg-slate-600 border border-slate-500 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="0">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-medium mb-1">Qty</label>
                    <input type="number" class="item-qty-input w-full px-2 py-2 bg-slate-600 border border-slate-500 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="1" min="1" value="1">
                </div>
            </div>
            <div class="mt-2">
                <label class="block text-xs font-medium mb-1">Subtotal</label>
                <div class="relative">
                    <span class="absolute left-2 top-1/2 transform -translate-y-1/2 text-slate-400 text-xs">Rp</span>
                    <input type="text" class="item-subtotal w-full pl-8 pr-2 py-2 bg-slate-600 border border-slate-500 rounded" readonly>
                </div>
            </div>
        </div>
    `;
    }
    
    // Reset expense form
    if (document.getElementById('expenseItemName')) {
        document.getElementById('expenseItemName').value = '';
    }
    if (document.getElementById('expensePurchasePrice')) {
        document.getElementById('expensePurchasePrice').value = '';
    }
    if (document.getElementById('expenseSellingPrice')) {
        document.getElementById('expenseSellingPrice').value = '';
    }
    if (document.getElementById('expenseItemCategory')) {
        document.getElementById('expenseItemCategory').value = '';
    }
    if (document.getElementById('expenseQuantity')) {
        document.getElementById('expenseQuantity').value = '';
    }
    if (document.getElementById('expenseCategory')) {
        document.getElementById('expenseCategory').value = '';
    }
    if (document.getElementById('expenseDate')) {
        document.getElementById('expenseDate').value = new Date().toISOString().split('T')[0];
    }
    if (document.getElementById('expenseDescription')) {
        document.getElementById('expenseDescription').value = '';
    }
    
    // --- PERBAIKAN KRUSIAL: Pasang event listener di sini ---
    // Ini akan menangani baris pertama dan semua baris baru
    attachAllItemEventListeners();
}

function closeTransactionModal() {
    if (transactionModal) {
        transactionModal.classList.add('hide');
    }
}

function setTransactionType(type) {
    if (transactionType) {
        transactionType.value = type;
    }
    
    if (type === 'income') {
        if (incomeTypeBtn) {
            incomeTypeBtn.classList.add('bg-green-600');
            incomeTypeBtn.classList.remove('bg-slate-700');
        }
        if (expenseTypeBtn) {
            expenseTypeBtn.classList.remove('bg-red-600');
            expenseTypeBtn.classList.add('bg-slate-700');
        }
        
        if (incomeForm) {
            incomeForm.classList.remove('hide');
        }
        if (expenseForm) {
            expenseForm.classList.add('hide');
        }
        
        // --- PERBAIKAN KRUSIAL: Sembunyikan kolom resi untuk penjualan ---
        const receiptNumberDiv = document.getElementById('receiptNumber').parentElement;
        if(receiptNumberDiv) {
            receiptNumberDiv.classList.add('hide');
        }
    } else {
        if (expenseTypeBtn) {
            expenseTypeBtn.classList.add('bg-red-600');
            expenseTypeBtn.classList.remove('bg-slate-700');
        }
        if (incomeTypeBtn) {
            incomeTypeBtn.classList.remove('bg-green-600');
            incomeTypeBtn.classList.add('bg-slate-700');
        }
        
        if (incomeForm) {
            incomeForm.classList.add('hide');
        }
        if (expenseForm) {
            expenseForm.classList.remove('hide');
        }
        
        // --- PERBAIKAN KRUSIAL: Tampilkan kembali kolom resi untuk restock ---
        const receiptNumberDiv = document.getElementById('receiptNumber').parentElement;
        if(receiptNumberDiv) {
            receiptNumberDiv.classList.remove('hide');
        }
    }
}

// Add more income items
function addMoreIncomeItems() {
    const incomeItemsContainer = document.getElementById('incomeItemsContainer');
    
    const newItemRow = document.createElement('div');
    newItemRow.className = 'income-item-row bg-slate-700 p-3 rounded-lg mt-2';
    newItemRow.innerHTML = `
        <div class="mb-2">
            <label class="block text-xs font-medium mb-1">Nama Barang</label>
            <div class="relative">
                <input type="text" class="item-name-input w-full px-3 py-2 bg-slate-600 border border-slate-500 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Ketik nama barang...">
                <div class="item-suggestions absolute z-10 w-full bg-slate-700 border border-slate-600 rounded mt-1 max-h-40 overflow-y-auto hide"></div>
            </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
            <div>
                <label class="block text-xs font-medium mb-1">Harga</label>
                <div class="relative">
                    <span class="absolute left-2 top-1/2 transform -translate-y-1/2 text-slate-400 text-xs">Rp</span>
                    <input type="number" class="item-price-input w-full pl-8 pr-2 py-2 bg-slate-600 border border-slate-500 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="0">
                </div>
            </div>
            <div>
                <label class="block text-xs font-medium mb-1">Qty</label>
                <input type="number" class="item-qty-input w-full px-2 py-2 bg-slate-600 border border-slate-500 rounded focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="1" min="1" value="1">
                </div>
            </div>
        </div>
        <div class="mt-2">
            <label class="block text-xs font-medium mb-1">Subtotal</label>
            <div class="relative">
                <span class="absolute left-2 top-1/2 transform -translate-y-1/2 text-slate-400 text-xs">Rp</span>
                <input type="text" class="item-subtotal w-full pl-8 pr-2 py-2 bg-slate-600 border border-slate-500 rounded" readonly>
            </div>
        </div>
        <button type="button" class="mt-2 text-red-400 text-sm hover:underline" onclick="this.parentElement.remove()">Hapus Barang</button>
    `;
    
    incomeItemsContainer.appendChild(newItemRow);
    
    // --- PERBAIKAN KRUSIAL: Pasang event listener hanya untuk baris baru ini ---
    attachItemEventListeners(newItemRow);
}

// --- FUNGSI BARU: Pasang event listener untuk SATU baris spesifik ---
function attachItemEventListeners(row) {
    const nameInput = row.querySelector('.item-name-input');
    const priceInput = row.querySelector('.item-price-input');
    const qtyInput = row.querySelector('.item-qty-input');
    const subtotalInput = row.querySelector('.item-subtotal');
    const suggestionsDiv = row.querySelector('.item-suggestions');
    
    // Calculate subtotal when price or quantity changes
    const calculateSubtotal = () => {
        const price = parseFloat(priceInput.value) || 0;
        const qty = parseInt(qtyInput.value) || 1;
        const subtotal = price * qty;
        subtotalInput.value = formatCurrency(subtotal);
        calculateTotal();
    };
    
    if (priceInput) {
        priceInput.addEventListener('input', calculateSubtotal);
    }
    if (qtyInput) {
        qtyInput.addEventListener('input', calculateSubtotal);
    }
    
    // Setup autocomplete for item name
    if (nameInput) {
        nameInput.addEventListener('input', function() {
            const query = this.value.toLowerCase();
            
            if (query.length < 1) {
                if (suggestionsDiv) {
                    suggestionsDiv.classList.add('hide');
                }
                return;
            }
            
            const filteredItems = allItems.filter(item => 
                item.name.toLowerCase().includes(query)
            );
            const limitedItems = filteredItems.slice(0, 5);
            
            if (suggestionsDiv) {
                suggestionsDiv.innerHTML = '';
                suggestionsDiv.classList.remove('hide');
                
                if (limitedItems.length === 0) {
                    return;
                }
                
                limitedItems.forEach(item => {
                    const suggestionItem = document.createElement('div');
                    suggestionItem.className = 'px-3 py-2 hover:bg-slate-600 cursor-pointer';
                    suggestionItem.textContent = item.name;
                    
                    suggestionItem.addEventListener('click', function() {
                        nameInput.value = item.name;
                        priceInput.value = item.price;
                        priceInput.dispatchEvent(new Event('input')); 
                        
                        if (suggestionsDiv) {
                            suggestionsDiv.classList.add('hide');
                        }
                    });
                    
                    suggestionsDiv.appendChild(suggestionItem);
                });
            }
        });
    }
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', function(e) {
        if (!nameInput.contains(e.target) && !suggestionsDiv.contains(e.target)) {
            if (suggestionsDiv) {
                suggestionsDiv.classList.add('hide');
            }
        }
    });
}

// --- FUNGSI BARU: Pasang event listener untuk SEMUA baris yang ada ---
function attachAllItemEventListeners() {
    const allRows = document.querySelectorAll('#incomeItemsContainer .income-item-row');
    allRows.forEach(row => {
        attachItemEventListeners(row);
    });
}

// Attach event listeners to expense item
function attachExpenseItemEventListeners() {
    const nameInput = document.getElementById('expenseItemName');
    const suggestionsDiv = document.getElementById('expenseItemSuggestions');
    
    // Setup autocomplete for item name
    if (nameInput) {
        nameInput.addEventListener('input', function() {
            const query = this.value.toLowerCase();
            
            if (query.length < 1) {
                if (suggestionsDiv) {
                    suggestionsDiv.classList.add('hide');
                }
                return;
            }
            
            let filteredItems = [];
            try {
                filteredItems = allItems.filter(item => 
                    item.name.toLowerCase().includes(query)
                );
            } catch (error) {
                console.error('Error filtering items:', error);
                return;
            }

            const limitedItems = filteredItems.slice(0, 5);
            
            if (suggestionsDiv) {
                suggestionsDiv.innerHTML = '';
                suggestionsDiv.classList.remove('hide');
                
                if (limitedItems.length === 0) {
                    return;
                }
                
                limitedItems.forEach(item => {
                    const suggestionItem = document.createElement('div');
                    suggestionItem.className = 'px-3 py-2 hover:bg-slate-600 cursor-pointer';
                    suggestionItem.textContent = item.name;
                    
                    suggestionItem.addEventListener('click', function() {
                        nameInput.value = item.name;
                        document.getElementById('expensePurchasePrice').value = item.cost;
                        document.getElementById('expenseSellingPrice').value = item.price;
                        document.getElementById('expenseItemCategory').value = item.category;
                        if (suggestionsDiv) {
                            suggestionsDiv.classList.add('hide');
                        }
                    });
                    
                    suggestionsDiv.appendChild(suggestionItem);
                });
            }
        });
        
        // Hide suggestions when clicking outside
        document.addEventListener('click', function(e) {
            if (!nameInput.contains(e.target) && !suggestionsDiv.contains(e.target)) {
                if (suggestionsDiv) {
                    suggestionsDiv.classList.add('hide');
                }
            }
        });
    }
}

// Calculate total for income items
function calculateTotal() {
    const itemRows = document.querySelectorAll('.income-item-row');
    let total = 0;
    
    itemRows.forEach(row => {
        const subtotalText = row.querySelector('.item-subtotal').value;
        const subtotal = parseFloat(subtotalText.replace(/[^\d]/g, '')) || 0;
        total += subtotal;
    });
    
    if (document.getElementById('totalAmount')) {
        document.getElementById('totalAmount').value = formatCurrency(total);
    }
}

// Handle save transaction
async function handleSaveTransaction() {
    const type = document.getElementById('transactionType').value;
    
    try {
        showLoading('saveTransaction');
        
        if (type === 'income') {
            await saveIncomeTransaction();
        } else {
            await saveExpenseTransaction();
        }
        
        closeTransactionModal();
        showToast('Transaksi berhasil disimpan', 'success');
        
        // Reload data
        if (typeof loadDashboardData === 'function') {
            loadDashboardData();
        }
        loadTransactions();
    } catch (error) {
        console.error('Error saving transaction:', error);
        showToast(error.message || 'Gagal menyimpan transaksi', 'error');
    } finally {
        hideLoading('saveTransaction');
    }
}

// Save income transaction
async function saveIncomeTransaction() {
    const date = document.getElementById('transactionDate').value;
    const categoryId = document.getElementById('transactionCategory').value;
    
    if (!categoryId) {
        throw new Error('Kategori harus dipilih');
    }
    
    const itemRows = document.querySelectorAll('.income-item-row');
    const items = [];
    
    itemRows.forEach(row => {
        const name = row.querySelector('.item-name-input').value;
        const price = parseFloat(row.querySelector('.item-price-input').value) || 0;
        const qty = parseInt(row.querySelector('.item-qty-input').value) || 1;
        
        if (name && price > 0) {
            items.push({ name, price, qty });
        }
    });
    
    if (items.length === 0) {
        throw new Error('Setidaknya satu barang harus ditambahkan');
    }
    
    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.qty), 0);
    
    // Save transaction
    const { data, error } = await supabase
        .from('transactions')
        .insert({
            user_id: currentUser.id,
            type: 'income',
            category_id: categoryId,
            amount: totalAmount,
            date,
            description: 'Penjualan Barang',
            items
        })
        .select();
    
    if (error) throw error;
    
    // Update item stock
    for (const item of items) {
        const { data: existingItem } = await supabase
            .from('items')
            .select('*')
            .eq('user_id', currentUser.id)
            .eq('name', item.name)
            .single();
        
        if (existingItem) {
            await supabase
                .from('items')
                .update({ stock: Math.max(0, existingItem.stock - item.qty) })
                .eq('id', existingItem.id);
        }
    }

    checkLowStockItems();
    
    return data;
}

// Save expense transaction
async function saveExpenseTransaction() {
    const itemName = document.getElementById('expenseItemName').value;
    const purchasePrice = parseFloat(document.getElementById('expensePurchasePrice').value) || 0;
    const sellingPrice = parseFloat(document.getElementById('expenseSellingPrice').value) || 0;
    const itemCategory = document.getElementById('expenseItemCategory').value;
    const quantity = parseInt(document.getElementById('expenseQuantity').value) || 1;
    const categoryId = document.getElementById('expenseCategory').value;
    const date = document.getElementById('expenseDate').value;
    const description = document.getElementById('expenseDescription').value;
    
    if (!itemName || purchasePrice <= 0 || !categoryId) {
        throw new Error('Nama barang, harga beli, dan kategori harus diisi');
    }
    
    const totalAmount = purchasePrice * quantity;
    
    // Save transaction
    const { data, error } = await supabase
        .from('transactions')
        .insert({
            user_id: currentUser.id,
            type: 'expense',
            category_id: categoryId,
            amount: totalAmount,
            date,
            description: 'Restock Barang',
        })
        .select();
    
    if (error) throw error;
    
    // Update or create item
    const { data: existingItem } = await supabase
        .from('items')
        .select('*')
        .eq('user_id', currentUser.id)
        .ilike('name', itemName)
        .single();
    
    if (existingItem) {
        await supabase
            .from('items')
            .update({
                stock: existingItem.stock + quantity,
                cost: purchasePrice,
                price: sellingPrice || existingItem.price,
                category: itemCategory || existingItem.category
            })
            .eq('id', existingItem.id);
    } else {
        await supabase
            .from('items')
            .insert({
                user_id: currentUser.id,
                name: itemName,
                cost: purchasePrice,
                price: sellingPrice || purchasePrice,
                stock: quantity,
                category: itemCategory || 'lainnya'
            });
    }
    
    return data;
}

// Initialize transactions page
document.addEventListener('DOMContentLoaded', () => {
    // Set today's date as default for transaction date
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('transactionDate');
    if (dateInput) {
        dateInput.value = today;
    }
    
    const expenseDateInput = document.getElementById('expenseDate');
    if (expenseDateInput) {
        expenseDateInput.value = today;
    }
    
    // Transaction modal
    if (addTransactionBtn) {
        addTransactionBtn.addEventListener('click', () => openTransactionModal());
    }
    if (cancelTransactionBtn) {
        cancelTransactionBtn.addEventListener('click', closeTransactionModal);
    }
    if (incomeTypeBtn) {
        incomeTypeBtn.addEventListener('click', () => setTransactionType('income'));
    }
    if (expenseTypeBtn) {
        expenseTypeBtn.addEventListener('click', () => setTransactionType('expense'));
    }
    if (document.getElementById('saveTransactionBtn')) {
        document.getElementById('saveTransactionBtn').addEventListener('click', handleSaveTransaction);
    }
    
    // Add more items button for income
    if (document.getElementById('addMoreItemsBtn')) {
        document.getElementById('addMoreItemsBtn').addEventListener('click', addMoreIncomeItems);
    }
    
    // Transaction tabs
    const allTab = document.getElementById('allTab');
    const incomeTab = document.getElementById('incomeTab');
    const expenseTab = document.getElementById('expenseTab');
    
    if (allTab) {
        allTab.addEventListener('click', () => filterTransactions('all'));
    }
    if (incomeTab) {
        incomeTab.addEventListener('click', () => filterTransactions('income'));
    }
    if (expenseTab) {
        expenseTab.addEventListener('click', () => filterTransactions('expense'));
    }
});