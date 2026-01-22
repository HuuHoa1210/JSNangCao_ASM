const API_URL = 'http://localhost:3000'; // Đổi thành URL server của bạn

// --- 1. CHỨC NĂNG CHUYỂN TAB ---
function showSection(sectionId) {
    // Ẩn tất cả section
    const sections = ['products', 'orders', 'users', 'categories']; // Thêm 'categories' vào mảng
    sections.forEach(id => {
        const el = document.getElementById(id + '-section');
        if (el) el.style.display = 'none';

        const tab = document.getElementById('tab-' + id);
        if (tab) tab.classList.remove('active');
    });

    // Hiện section được chọn
    const currentSec = document.getElementById(sectionId + '-section');
    if (currentSec) currentSec.style.display = 'block';

    const currentTab = document.getElementById('tab-' + sectionId);
    if (currentTab) currentTab.classList.add('active');

    // Load dữ liệu tương ứng
    if (sectionId === 'orders') loadOrders();
    if (sectionId === 'users') loadUsers();
    if (sectionId === 'categories') loadCategories(); // Thêm dòng này
}

// --- 2. QUẢN LÝ SẢN PHẨM ---
// Biến lưu ảnh
let currentImageUrl = '';
const fileInput = document.getElementById('file-upload');
const previewImg = document.getElementById('preview-img');
const urlInput = document.getElementById('image-url');

// Xử lý upload ảnh (Demo hiển thị local)
if (fileInput) {
    fileInput.addEventListener('change', function (e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function (e) {
                currentImageUrl = e.target.result; // Chuyển ảnh thành base64 để xem trước
                previewImg.src = currentImageUrl;
                previewImg.style.display = 'block';
            }
            reader.readAsDataURL(file);
        }
    });
}
if (urlInput) {
    urlInput.addEventListener('input', function () {
        if (this.value) {
            currentImageUrl = this.value;
            previewImg.src = this.value;
            previewImg.style.display = 'block';
        }
    });
}

// Load Sản phẩm
async function loadProducts() {
    const res = await fetch(`${API_URL}/products`);
    const data = await res.json();
    // Sort ID giảm dần
    data.sort((a, b) => b.id - a.id);

    const html = data.map(p => `
        <tr>
            <td>${p.id}</td>
            <td><img src="${p.image}" alt=""></td>
            <td>${p.name}</td>
            <td style="color:#d32f2f; font-weight:bold;">${Number(p.price).toLocaleString()}đ</td>
            <td>${p.category}</td>
            <td>${p.isFeatured ? '<span style="color:red">Hot</span>' : 'Thường'}</td>
            <td>
                <button class="btn btn-danger" onclick="deleteProduct('${p.id}')">Xóa</button>
            </td>
        </tr>
    `).join('');
    document.getElementById('product-table-body').innerHTML = html;
}

// Thêm Sản phẩm
document.getElementById('product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const product = {
        // Tạo ID ngẫu nhiên hoặc server tự sinh
        id: Date.now().toString(),
        name: document.getElementById('name').value,
        price: Number(document.getElementById('price').value),
        image: currentImageUrl || 'https://placehold.co/100',
        category: document.getElementById('category').value,
        description: document.getElementById('description').value,
        isFeatured: document.getElementById('isFeatured').value === 'true',
        date: new Date().toISOString().split('T')[0]
    };

    await fetch(`${API_URL}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
    });

    alert('Thêm sản phẩm thành công!');
    document.getElementById('product-form').reset();
    document.getElementById('product-form-container').style.display = 'none';
    loadProducts();
});

async function deleteProduct(id) {
    if (confirm('Bạn chắc chắn muốn xóa?')) {
        await fetch(`${API_URL}/products/${id}`, { method: 'DELETE' });
        loadProducts();
    }
}

// Toggle Form
document.getElementById('toggle-form-btn').addEventListener('click', () => {
    const form = document.getElementById('product-form-container');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
});


// --- 3. QUẢN LÝ ĐƠN HÀNG ---
async function loadOrders() {
    const res = await fetch(`${API_URL}/orders`);
    let orders = await res.json();
    orders.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));

    const html = orders.map(o => {
        let color = o.status === 'Chờ xử lý' ? 'orange' : (o.status === 'Hoàn thành' ? 'green' : 'blue');
        return `
        <tr>
            <td>#${o.id}</td>
            <td>
                <b>${o.userName}</b><br>
                <small>${o.userPhone}</small>
            </td>
            <td style="color:#d32f2f; font-weight:bold;">${Number(o.totalPrice).toLocaleString()}đ</td>
            <td>${o.paymentMethod}</td>
            <td style="color:${color}; font-weight:bold;">${o.status}</td>
            <td>
                <select onchange="updateStatus('${o.id}', this.value)" style="padding:5px;">
                    <option value="" disabled selected>Cập nhật</option>
                    <option value="Đã xác nhận">Đã xác nhận</option>
                    <option value="Đang giao">Đang giao</option>
                    <option value="Hoàn thành">Hoàn thành</option>
                    <option value="Đã hủy">Hủy đơn</option>
                </select>
                <button class="btn btn-primary" onclick="showInvoice('${o.id}')" style="...">Xem hóa đơn</button>
            </td>
        </tr>
        `;
    }).join('');
    document.getElementById('order-table-body').innerHTML = html;
}
async function showInvoice(orderId) {
    try {
        const res = await fetch(`${API_URL}/orders/${orderId}`);
        const order = await res.json();

        const itemsHtml = order.items.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>
                    <div>${item.name}</div>
                    ${item.selectedSize ? `<small>Size: ${item.selectedSize}</small>` : ''}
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
            
            <div style="text-align:center; margin-top:20px; font-style:italic; color:#666;">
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

window.onclick = function(event) {
    const modal = document.getElementById('invoice-modal');
    if (event.target == modal) {
        modal.style.display = "none";
    }
}
async function updateStatus(id, status) {
    if (confirm(`Đổi trạng thái đơn #${id} thành: ${status}?`)) {
        await fetch(`${API_URL}/orders/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: status })
        });
        loadOrders();
    }
}

async function viewOrder(id) {
    const res = await fetch(`${API_URL}/orders/${id}`);
    const o = await res.json();
    let items = o.items.map(i => `- ${i.name} (SL: ${i.quantity})`).join('\n');
    alert(`CHI TIẾT ĐƠN HÀNG #${o.id}\nĐịa chỉ: ${o.shippingAddress}\nSản phẩm:\n${items}\nTổng: ${Number(o.totalPrice).toLocaleString()}đ`);
}


// --- 4. QUẢN LÝ USER ---
async function loadUsers() {
    const res = await fetch(`${API_URL}/users`);
    const users = await res.json();

    const html = users.map(u => `
        <tr>
            <td>${u.id}</td>
            <td>${u.fullname}</td>
            <td>${u.email}</td>
            <td>${u.phone}</td>
            <td>
                <span style="background:${u.role === 'admin' ? '#1e293b' : '#e0f2fe'}; color:${u.role === 'admin' ? 'white' : '#0284c7'}; padding:3px 8px; border-radius:4px;">
                    ${u.role}
                </span>
            </td>
            <td>
                <button class="btn btn-danger" onclick="deleteUser('${u.id}')">Xóa</button>
            </td>
        </tr>
    `).join('');
    document.getElementById('user-table-body').innerHTML = html;
}


async function deleteUser(id) {
    if (confirm('Xóa người dùng này?')) {
        await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
        loadUsers();
    }
}


function logout() {
    localStorage.removeItem('user_login');
    window.location.href = 'index.html';
}
// --- 5. QUẢN LÝ DANH MỤC ---

// Hàm tải danh sách danh mục ra bảng
async function loadCategories() {
    const res = await fetch(`${API_URL}/categories`);
    const categories = await res.json();

    const html = categories.map(c => `
        <tr>
            <td>${c.id}</td>
            <td style="font-weight:600;">${c.name}</td>
            <td>
                <button class="btn btn-danger" onclick="deleteCategory('${c.id}')" style="padding:5px 10px; font-size:0.8rem;">
                    Xóa
                </button>
            </td>
        </tr>
    `).join('');

    document.getElementById('category-table-body').innerHTML = html;
}

// Bật tắt form thêm danh mục
function toggleCategoryForm() {
    const form = document.getElementById('category-form-container');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

// Xử lý Thêm danh mục mới
document.getElementById('category-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('cat-name').value.trim();

    if (!name) return alert("Vui lòng nhập tên!");

    try {
        // 1. Lấy danh sách danh mục hiện tại để tính ID
        const res = await fetch(`${API_URL}/categories`);
        const categories = await res.json();

        // 2. Tìm ID lớn nhất hiện có
        let maxId = 0;
        if (categories.length > 0) {
            // Chuyển ID sang số để so sánh (vì trong json nó là chuỗi)
            const ids = categories.map(c => Number(c.id));
            // Lấy số lớn nhất (Lọc bỏ các giá trị không phải số nếu có lỗi)
            const validIds = ids.filter(id => !isNaN(id));
            if (validIds.length > 0) {
                maxId = Math.max(...validIds);
            }
        }

        // 3. Tạo ID mới = ID lớn nhất + 1
        const nextId = (maxId + 1).toString();

        const newCat = {
            id: nextId,
            name: name
        };

        // 4. Gửi lên Server
        await fetch(`${API_URL}/categories`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newCat)
        });

        alert("Thêm danh mục thành công!");
        document.getElementById('category-form').reset();
        toggleCategoryForm();
        loadCategories();
        loadCategoriesToSelect();

    } catch (error) {
        console.error("Lỗi thêm danh mục:", error);
        alert("Có lỗi xảy ra!");
    }
});

// Xóa danh mục
async function deleteCategory(id) {
    if (confirm("Bạn có chắc chắn muốn xóa danh mục này? Lưu ý: Các sản phẩm thuộc danh mục này sẽ bị mất nhóm.")) {
        await fetch(`${API_URL}/categories/${id}`, { method: 'DELETE' });
        loadCategories();
        loadCategoriesToSelect();
    }
}
// --- HÀM HỖ TRỢ FORM SẢN PHẨM ---
// Gọi hàm này ngay khi trang web tải xong
async function loadCategoriesToSelect() {
    try {
        const res = await fetch(`${API_URL}/categories`);
        const categories = await res.json();

        const select = document.getElementById('category');
        if (!select) return;

        // Giữ lại option đầu tiên (placeholder)
        select.innerHTML = '<option value="" disabled selected>-- Chọn danh mục --</option>';

        categories.forEach(c => {
            const option = document.createElement('option');
            option.value = c.name; // Lưu ý: Ở đây ta đang lưu "Tên" vào DB sản phẩm. 
            option.innerText = c.name;
            select.appendChild(option);
        });
    } catch (e) {
        console.error("Lỗi tải danh mục vào form:", e);
    }
}



// --- KHỞI CHẠY ---
// Mặc định load Sản phẩm khi vào trang
loadProducts();
loadCategoriesToSelect();