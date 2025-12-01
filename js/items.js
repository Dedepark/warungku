// Load items
async function loadItems(search = '') {
    try {
        let query = supabase
            .from('items')
            .select('*')
            .eq('user_id', currentUser.id)
            .order('name');
        
        if (search) {
            query = query.ilike('name', `%${search}%`);
        }
        
        const { data, error } = await query;
        
        if (error) throw error;
        
        const container = document.getElementById('itemsList');
        if (container) {
            container.innerHTML = '';
            
            if (data.length === 0) {
                container.innerHTML = '<p class="text-center text-slate-400 py-4">Belum ada barang</p>';
                return;
            }
            
            data.forEach(item => {
                const itemElement = createItemElement(item);
                container.appendChild(itemElement);
            });
        }
    } catch (error) {
        console.error('Error loading items:', error);
        showToast('Gagal memuat barang', 'error');
    }

    checkLowStockItems();
}

function createItemElement(item) {
    const element = document.createElement('div');
    element.className = 'bg-slate-800 rounded-lg p-4 relative'; // --- PERUBAHAN 4: Tambahkan 'relative' ---
    element.setAttribute('data-item-id', item.id); // --- PERUBAHAN 5: Tambahkan ID untuk scroll ---
    
    const profit = item.price - item.cost;
    const profitPercent = item.cost > 0 ? (profit / item.cost * 100).toFixed(1) : 0;
    
    // --- PERUBAHAN 6: Cek apakah notifikasi sudah dilihat ---
    const seenNotifications = JSON.parse(localStorage.getItem('seenNotifications') || '[]');
    const isNotificationSeen = seenNotifications.includes(item.id);
    
    element.innerHTML = `
        <div class="flex items-center justify-between mb-2">
            <h3 class="font-medium">${item.name}</h3>
            <span class="bg-slate-700 px-2 py-1 rounded text-xs">${item.category}</span>
            <!-- --- PERUBAHAN 7: Tambahkan indikator titik merah --->
            ${item.stock < 15 && !isNotificationSeen ? '<div class="low-stock-indicator"></div>' : ''}
        </div>
        <div class="grid grid-cols-2 gap-2 mb-2">
            <div>
                <p class="text-xs text-slate-400">Harga Jual</p>
                <p class="font-medium">${formatCurrency(item.price)}</p>
            </div>
            <div>
                <p class="text-xs text-slate-400">Harga Beli</p>
                <p class="font-medium">${formatCurrency(item.cost)}</p>
            </div>
        </div>
        <div class="flex items-center justify-between">
            <div>
                <p class="text-xs text-slate-400">Stok</p>
                <p class="font-medium">${item.stock} ${item.stock <= 5 ? '<span class="text-red-400 text-xs">(Rendah)</span>' : ''}</p>
            </div>
            <div>
                <p class="text-xs text-slate-400">Keuntungan</p>
                <p class="font-medium ${profit >= 0 ? 'text-green-500' : 'text-red-500'}">${profit >= 0 ? '+' : ''}${formatCurrency(profit)} (${profitPercent}%)</p>
            </div>
        </div>
        <div class="flex space-x-2 mt-3">
            <button class="flex-1 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors" onclick="deleteItem('${item.id}')">
                <i class="fas fa-trash mr-1"></i> Hapus
            </button>
        </div>
    `;
    
    // --- PERUBAHAN 8: Tandai notifikasi sebagai dilihat saat item diklik ---
    element.addEventListener('click', () => {
        if (item.stock < 15) {
            markNotificationAsRead(item.id);
        }
    });
    
    return element;
}

// Delete item
async function deleteItem(itemId) {
    if (!confirm('Apakah Anda yakin ingin menghapus barang ini?')) {
        return;
    }
    
    try {
        const { error } = await supabase
            .from('items')
            .delete()
            .eq('id', itemId);
        
        if (error) throw error;
        
        showToast('Barang berhasil dihapus', 'success');
        
        // Reload items
        loadItems();
    } catch (error) {
        console.error('Error deleting item:', error);
        showToast('Gagal menghapus barang', 'error');
    }
}

// Handle search items
function handleSearchItems(e) {
    const search = e.target.value;
    loadItems(search);
}

// Initialize items page
document.addEventListener('DOMContentLoaded', () => {
    // Add event listener to search input
    const searchInput = document.getElementById('searchItem');
    if (searchInput) {
        searchInput.addEventListener('input', handleSearchItems);
    }
});