// Kiểm tra đăng nhập
const user = JSON.parse(localStorage.getItem('user_login'));
if (!user) {
    alert("Vui lòng đăng nhập!");
    window.location.href = 'login.html';
}

const API_URL = 'http://localhost:3000';

// --- INIT ---
function init() {
    loadUserInfo();
    loadOrders();
    loadAddresses();
}

// --- 1. HIỂN THỊ THÔNG TIN USER ---
function loadUserInfo() {
    // Sidebar
    document.getElementById('sidebar-name').innerText = user.fullname;
    document.getElementById('sidebar-email').innerText = user.email;
    document.getElementById('avatar-img').src = `https://ui-avatars.com/api/?name=${user.fullname}&background=4f46e5&color=fff`;

    // Form cập nhật
    document.getElementById('edit-fullname').value = user.fullname;
    document.getElementById('edit-email').value = user.email;
    document.getElementById('edit-phone').value = user.phone;
}

// --- 2. QUẢN LÝ ĐƠN HÀNG ---
async function loadOrders() {
    try {
        const res = await fetch(`${API_URL}/orders?userId=${user.id}`);
        const orders = await res.json();
        
        // Sắp xếp đơn mới nhất lên đầu
        orders.sort((a,b) => (Number(b.id)||0) - (Number(a.id)||0));

        const tbody = document.getElementById('order-list-body');
        
        if (orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:#666;">Bạn chưa có đơn hàng nào.</td></tr>';
            return;
        }

        tbody.innerHTML = orders.map(o => {
            // Màu sắc trạng thái
            let statusColor = '#eee'; 
            let statusText = '#333';
            
            // Logic nút Hủy
            let cancelButton = '';

            if(o.status === 'Chờ xử lý') { 
                statusColor = '#fff7ed'; statusText = '#c2410c'; // Cam
                cancelButton = `
                    <button class="btn" style="padding: 6px 12px; font-size: 0.8rem; background: #ef4444; color: white; margin-left: 5px;" onclick="cancelOrder('${o.id}')">
                        Hủy
                    </button>
                `;
            }
            else if(o.status === 'Đã xác nhận') { statusColor = '#eff6ff'; statusText = '#1d4ed8'; }
            else if(o.status === 'Đang giao') { statusColor = '#e0e7ff'; statusText = '#4338ca'; }
            else if(o.status === 'Hoàn thành') { statusColor = '#f0fdf4'; statusText = '#15803d'; }
            else if(o.status === 'Đã hủy') { statusColor = '#fef2f2'; statusText = '#b91c1c'; }

            return `
                <tr>
                    <td>#${o.id}</td>
                    <td>${o.date}</td>
                    <td style="font-weight:bold; color:#d32f2f;">${Number(o.totalPrice).toLocaleString()} đ</td>
                    <td>
                        <span class="status-badge" style="background:${statusColor}; color:${statusText}">
                            ${o.status}
                        </span>
                    </td>
                    <td>
                        <div style="display:flex; align-items:center;">
                            <button class="btn" style="padding: 6px 12px; font-size: 0.8rem; background: #3b82f6; color: white;" onclick="showInvoice('${o.id}')">
                                Chi tiết
                            </button>
                            ${cancelButton}
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    } catch (error) {
        console.error(error);
        document.getElementById('order-list-body').innerHTML = '<tr><td colspan="5">Lỗi tải dữ liệu.</td></tr>';
    }
}

// Hủy đơn hàng
async function cancelOrder(orderId) {
    if(!confirm(`Bạn có chắc chắn muốn hủy đơn hàng #${orderId} không?`)) return;

    try {
        await fetch(`${API_URL}/orders/${orderId}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ status: 'Đã hủy' })
        });
        alert("Đã hủy đơn hàng thành công!");
        loadOrders(); 
    } catch (error) {
        alert("Lỗi khi hủy đơn hàng!");
    }
}

// --- 3. XEM CHI TIẾT HÓA ĐƠN ---
async function showInvoice(orderId) {
    try {
        const res = await fetch(`${API_URL}/orders/${orderId}`);
        const order = await res.json();
        
        const itemsHtml = order.items.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <div>${item.name}</div>
                    ${item.selectedSize ? `<small style="color:#666">Phân loại: ${item.selectedSize}</small>` : ''}
                </td>
                <td class="text-right">${item.quantity}</td>
                <td class="text-right">${Number(item.price).toLocaleString()}đ</td>
                <td class="text-right">${Number(item.price * item.quantity).toLocaleString()}đ</td>
            </tr>
        `).join('');

        const html = `
            <div class="invoice-header-box">
                <div class="invoice-title">HÓA ĐƠN BÁN HÀNG</div>
                <div class="invoice-id">Mã đơn: #${order.id}</div>
                <div>Ngày đặt: ${order.date}</div>
            </div>
            
            <div class="invoice-info">
                <p><strong>Khách hàng:</strong> ${order.userName}</p>
                <p><strong>Số điện thoại:</strong> ${order.userPhone}</p>
                <p><strong>Địa chỉ:</strong> ${order.shippingAddress || 'Tại cửa hàng'}</p>
                <p><strong>Thanh toán:</strong> ${order.paymentMethod || 'Tiền mặt'}</p>
                <p><strong>Trạng thái:</strong> ${order.status}</p>
            </div>

            <table class="invoice-items-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Sản phẩm</th>
                        <th>SL</th>
                        <th>Đơn giá</th>
                        <th>Thành tiền</th>
                    </tr>
                </thead>
                <tbody>${itemsHtml}</tbody>
            </table>

            <div class="invoice-summary">
                <p>Tạm tính: ${Number(order.tempPrice || order.totalPrice).toLocaleString()} đ</p>
                <p>Giảm giá: -${Number(order.discount || 0).toLocaleString()} đ</p>
                <div class="invoice-total">TỔNG CỘNG: ${Number(order.totalPrice).toLocaleString()} đ</div>
            </div>
            
            <div style="text-align:center; margin-top:20px; font-style:italic; color:#666; font-size:0.9rem;">
                Cảm ơn quý khách đã mua hàng tại HuuHoa Store!
            </div>
        `;

        document.getElementById('invoice-detail-body').innerHTML = html;
        document.getElementById('invoice-modal').style.display = 'flex';
    } catch (e) {
        alert("Lỗi tải hóa đơn");
    }
}

function closeInvoice() {
    document.getElementById('invoice-modal').style.display = 'none';
}

// --- 4. QUẢN LÝ ĐỊA CHỈ (MỚI) ---
function loadAddresses() {
    const list = document.getElementById('address-list');
    if (!list) return;

    const addresses = user.addresses || [];

    if (addresses.length === 0) {
        list.innerHTML = '<p style="color:#666; font-style:italic; text-align:center; margin-top:20px;">Bạn chưa lưu địa chỉ nào.</p>';
        return;
    }

    list.innerHTML = addresses.map((addr, index) => `
        <div style="display:flex; justify-content:space-between; align-items:center; border:1px solid #e5e7eb; padding:15px; border-radius:8px; margin-bottom:10px; background:white; box-shadow: 0 2px 5px rgba(0,0,0,0.02);">
            <div>
                <strong style="color:#374151; display:block; margin-bottom:4px;">Địa chỉ ${index + 1}</strong> 
                <span style="color:#4b5563;">${addr.detail}</span>
            </div>
            <button class="btn" style="background:#fee2e2; color:#b91c1c; padding:6px 12px; font-size:0.85rem;" onclick="deleteAddress('${addr.id}')">
                <i class="fas fa-trash"></i> Xóa
            </button>
        </div>
    `).join('');
}

async function addNewAddress() {
    const input = document.getElementById('new-address-input');
    const detail = input.value.trim();
    if (!detail) return alert("Vui lòng nhập địa chỉ!");

    const newAddr = { id: Date.now().toString(), detail: detail };
    const currentAddresses = user.addresses || [];
    const updatedAddresses = [...currentAddresses, newAddr];

    try {
        await fetch(`${API_URL}/users/${user.id}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ addresses: updatedAddresses })
        });

        const updatedUser = { ...user, addresses: updatedAddresses };
        localStorage.setItem('user_login', JSON.stringify(updatedUser));
        Object.assign(user, updatedUser); // Cập nhật biến user hiện tại
        
        input.value = '';
        loadAddresses();
        alert("Đã thêm địa chỉ mới!");
    } catch (e) { alert("Lỗi khi thêm địa chỉ!"); }
}

async function deleteAddress(id) {
    if(!confirm("Bạn chắc chắn muốn xóa địa chỉ này?")) return;

    const updatedAddresses = user.addresses.filter(a => a.id !== id);

    try {
        await fetch(`${API_URL}/users/${user.id}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ addresses: updatedAddresses })
        });

        const updatedUser = { ...user, addresses: updatedAddresses };
        localStorage.setItem('user_login', JSON.stringify(updatedUser));
        Object.assign(user, updatedUser);

        loadAddresses();
    } catch (e) { alert("Lỗi khi xóa!"); }
}

// --- 5. CẬP NHẬT THÔNG TIN CÁ NHÂN ---
async function handleUpdateProfile(e) {
    e.preventDefault();
    const newName = document.getElementById('edit-fullname').value.trim();
    const newPhone = document.getElementById('edit-phone').value.trim();

    if(!newName || !newPhone) { alert("Vui lòng nhập tên và SĐT!"); return; }

    const updatedUser = { ...user, fullname: newName, phone: newPhone };

    try {
        await fetch(`${API_URL}/users/${user.id}`, {
            method: 'PATCH',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ fullname: newName, phone: newPhone })
        });
        localStorage.setItem('user_login', JSON.stringify(updatedUser));
        alert("Cập nhật thành công!");
        location.reload(); 
    } catch (error) { alert("Lỗi update!"); }
}

// --- TIỆN ÍCH ---
function switchTab(tabName, element) {
    const tabs = ['orders', 'addresses', 'settings'];
    tabs.forEach(t => document.getElementById('tab-' + t).style.display = 'none');
    
    document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));

    document.getElementById('tab-' + tabName).style.display = 'block';
    if (element) element.classList.add('active');
    
    if(tabName === 'addresses') loadAddresses();
}

function logout() {
    if(confirm('Bạn có chắc muốn đăng xuất?')) {
        localStorage.removeItem('user_login');
        window.location.href = 'index.html';
    }
}

// Đóng modal khi click ngoài
window.onclick = function(event) {
    const modal = document.getElementById('invoice-modal');
    if (event.target == modal) {
        modal.style.display = "none";
    }
}

// Start
init();