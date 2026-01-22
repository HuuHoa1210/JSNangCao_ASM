// --- BẢO VỆ TRANG GIỎ HÀNG (Admin không được vào) ---
const currentUserCheck = JSON.parse(localStorage.getItem('user_login'));

// Nếu là Admin thì đá về trang Admin ngay lập tức
if (currentUserCheck && currentUserCheck.role === 'admin') {
    alert("Tài khoản Admin không được phép truy cập giỏ hàng! Vui lòng dùng tài khoản User.");
    window.location.href = 'admin.html';
    // Ngưng thực thi các code phía dưới
    throw new Error("Admin access denied"); 
}

// --- LOGIC GIỎ HÀNG CHÍNH ---

// Lấy giỏ hàng từ LocalStorage
let cart = JSON.parse(localStorage.getItem('my_cart')) || [];
const user = JSON.parse(localStorage.getItem('user_login'));

// Hàm hiển thị giỏ hàng
function renderCart() {
    const tbody = document.getElementById('cart-body');
    const totalSpan = document.getElementById('cart-total');
    
    // Nếu không tìm thấy bảng (tránh lỗi nếu nhúng file js vào trang khác)
    if (!tbody) return;

    if (cart.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding: 20px;">Giỏ hàng của bạn đang trống!</td></tr>';
        totalSpan.innerText = '0 đ';
        return;
    }

    let total = 0;
    let html = cart.map((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        return `
            <tr>
                <td>${item.name}</td>
                <td><img src="${item.image}" style="width:50px; height:50px; object-fit:cover; border-radius:4px;"></td>
                <td>${Number(item.price).toLocaleString('vi-VN')} đ</td>
                <td>
                    <div style="display:flex; align-items:center; justify-content:center; gap:5px;">
                        <button class="qty-btn" onclick="updateQty(${index}, -1)">-</button>
                        <span>${item.quantity}</span>
                        <button class="qty-btn" onclick="updateQty(${index}, 1)">+</button>
                    </div>
                </td>
                <td style="color:#d32f2f; font-weight:bold;">${itemTotal.toLocaleString('vi-VN')} đ</td>
                <td>
                    <button class="btn btn-delete" onclick="removeItem(${index})">
                        <i class="fas fa-trash"></i> Xóa
                    </button>
                </td>
            </tr>
        `;
    }).join('');

    tbody.innerHTML = html;
    if (totalSpan) {
        totalSpan.innerText = total.toLocaleString('vi-VN') + ' đ';
    }
}

// Hàm cập nhật số lượng
function updateQty(index, change) {
    if (cart[index].quantity + change > 0) {
        cart[index].quantity += change;
    }
    saveCart();
}

// Hàm xóa sản phẩm
function removeItem(index) {
    if (confirm('Bạn có chắc muốn xóa sản phẩm này khỏi giỏ hàng?')) {
        cart.splice(index, 1);
        saveCart();
    }
}

// Hàm lưu vào LocalStorage và render lại
function saveCart() {
    localStorage.setItem('my_cart', JSON.stringify(cart));
    renderCart();
}
// Sang trang checkout
function goToCheckout() {
    if (cart.length === 0) {
        alert('Giỏ hàng trống!');
        return;
    }
    const user = JSON.parse(localStorage.getItem('user_login'));
    if (!user) {
        alert('Vui lòng đăng nhập để tiếp tục!');
        window.location.href = 'login.html';
        return;
    }
    
    // Đánh dấu đây là hành động Thanh toán từ giỏ hàng
    localStorage.setItem('checkout_type', 'cart');
    
    window.location.href = 'checkout.html';
}

// Hàm xử lý thanh toán
async function handleCheckout() {
    if (cart.length === 0) {
        alert('Giỏ hàng trống! Vui lòng thêm sản phẩm.');
        return;
    }
    
    // Bắt buộc đăng nhập mới được thanh toán
    if (!user) {
        alert('Vui lòng đăng nhập để thanh toán!');
        window.location.href = 'login.html';
        return;
    }

    const confirmOrder = confirm('Xác nhận đặt hàng?');
    if (confirmOrder) {
        const order = {
            userId: user.id, // ID của user lấy từ json-server hoặc mongodb _id
            userName: user.fullname,
            userPhone: user.phone,
            items: cart, // Lưu danh sách hàng đã mua
            totalPrice: cart.reduce((sum, i) => sum + i.price * i.quantity, 0),
            date: new Date().toISOString().split('T')[0], // Lấy ngày hiện tại YYYY-MM-DD
            status: 'Pending' // Trạng thái mặc định là Chờ xử lý
        };

        try {
            // Gửi đơn hàng lên Server
            const response = await fetch('http://localhost:3000/orders', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(order)
            });

            if (response.ok) {
                alert('Đặt hàng thành công! Cảm ơn bạn đã mua sắm.');
                // Xóa giỏ hàng sau khi mua thành công
                localStorage.removeItem('my_cart');
                cart = [];
                // Chuyển hướng sang trang Profile để xem lịch sử đơn
                window.location.href = 'profile.html';
            } else {
                alert('Có lỗi xảy ra khi gửi đơn hàng. Vui lòng thử lại!');
            }
        } catch (error) {
            console.error('Lỗi thanh toán:', error);
            alert('Không thể kết nối đến server!');
        }
    }
}

// Gọi hàm render ngay khi tải trang
renderCart();