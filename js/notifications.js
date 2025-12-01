// --- PERUBAHAN 3: File baru untuk logika notifikasi ---

// DOM Elements
const notificationBtn = document.getElementById('notificationBtn');
const notificationDropdown = document.getElementById('notificationDropdown');
const notificationBadge = document.getElementById('notificationBadge');
const notificationList = document.getElementById('notificationList');
const clearAllNotificationsBtn = document.getElementById('clearAllNotifications');

// Fungsi untuk membuka/menutup dropdown notifikasi
function toggleNotificationDropdown() {
    if (notificationDropdown.classList.contains('hide')) {
        notificationDropdown.classList.remove('hide');
        // Tandai notifikasi sebagai dibaca saat dropdown dibuka
        markAllNotificationsAsRead();
    } else {
        notificationDropdown.classList.add('hide');
    }
}

// Fungsi untuk menandai semua notifikasi sebagai dibaca
function markAllNotificationsAsRead() {
    const seenNotifications = JSON.parse(localStorage.getItem('seenNotifications') || '[]');
    const lowStockItems = getLowStockItems();
    
    lowStockItems.forEach(item => {
        if (!seenNotifications.includes(item.id)) {
            seenNotifications.push(item.id);
        }
    });
    
    localStorage.setItem('seenNotifications', JSON.stringify(seenNotifications));
    updateNotificationBadge();
    renderNotifications();
}

// Fungsi untuk menandai notifikasi sebagai dibaca
function markNotificationAsRead(itemId) {
    const seenNotifications = JSON.parse(localStorage.getItem('seenNotifications') || '[]');
    
    if (!seenNotifications.includes(itemId)) {
        seenNotifications.push(itemId);
        localStorage.setItem('seenNotifications', JSON.stringify(seenNotifications));
        updateNotificationBadge();
        renderNotifications();
    }
}

// Fungsi untuk mendapatkan jumlah notifikasi yang belum dibaca
function getUnreadNotificationsCount() {
    const seenNotifications = JSON.parse(localStorage.getItem('seenNotifications') || '[]');
    const lowStockItems = getLowStockItems();
    
    return lowStockItems.filter(item => !seenNotifications.includes(item.id)).length;
}

// Fungsi untuk memperbarui badge notifikasi
function updateNotificationBadge() {
    const unreadCount = getUnreadNotificationsCount();
    
    if (unreadCount > 0) {
        notificationBadge.textContent = unreadCount > 99 ? '99+' : unreadCount.toString();
        notificationBadge.classList.remove('hide');
    } else {
        notificationBadge.classList.add('hide');
    }
}

// Fungsi untuk merender notifikasi
function renderNotifications() {
    const seenNotifications = JSON.parse(localStorage.getItem('seenNotifications') || '[]');
    const lowStockItems = getLowStockItems();
    
    if (lowStockItems.length === 0) {
        notificationList.innerHTML = '<div class="p-4 text-center text-slate-400 text-sm">Tidak ada notifikasi stok rendah</div>';
        return;
    }
    
    notificationList.innerHTML = '';
    
    lowStockItems.forEach(item => {
        const isSeen = seenNotifications.includes(item.id);
        const notificationItem = document.createElement('div');
        notificationItem.className = 'notification-item';
        notificationItem.innerHTML = `
            <div class="notification-item-header">
                <span class="notification-item-title">${item.name}</span>
                ${isSeen ? '' : '<span class="text-xs text-blue-400">Baru</span>'}
            </div>
            <div class="notification-item-stock ${item.stock <= 5 ? 'low' : ''}">
                Stok: ${item.stock}
            </div>
        `;
        
        notificationItem.addEventListener('click', () => {
            markNotificationAsRead(item.id);
            // Arahkan ke halaman barang
            showScreen('items');
            // Scroll ke barang
            setTimeout(() => {
                const itemElement = document.querySelector(`[data-item-id="${item.id}"]`);
                if (itemElement) {
                    itemElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    // Highlight item temporarily
                    itemElement.classList.add('ring-2', 'ring-blue-500');
                    setTimeout(() => {
                        itemElement.classList.remove('ring-2', 'ring-blue-500');
                    }, 2000);
                }
            }, 300);
        });
        
        notificationList.appendChild(notificationItem);
    });
}

// Fungsi untuk mendapatkan barang dengan stok rendah
function getLowStockItems() {
    if (!allItems || allItems.length === 0) {
        return [];
    }
    
    return allItems.filter(item => item.stock < 15);
}

// Inisialisasi notifikasi
document.addEventListener('DOMContentLoaded', () => {
    // Event listener untuk tombol notifikasi
    if (notificationBtn) {
        notificationBtn.addEventListener('click', toggleNotificationDropdown);
    }
    
    // Event listener untuk tombol "Tandai semua telah dibaca"
    if (clearAllNotificationsBtn) {
        clearAllNotificationsBtn.addEventListener('click', markAllNotificationsAsRead);
    }

    // Tutup dropdown saat klik di luar
    document.addEventListener('click', function(e) {
        if (!notificationBtn.contains(e.target) && !notificationDropdown.contains(e.target)) {
            notificationDropdown.classList.add('hide');
        }
    });
});

// Fungsi untuk memeriksa stok rendah (dipanggil dari file lain)
function checkLowStockItems() {
    renderNotifications();
    updateNotificationBadge();
}