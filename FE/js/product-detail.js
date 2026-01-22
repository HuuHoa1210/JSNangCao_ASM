// Lấy ID từ URL
const urlParams = new URLSearchParams(window.location.search);
const productId = urlParams.get('id');

const detailContainer = document.getElementById('product-detail-content');
const relatedList = document.getElementById('related-list');
const breadcrumbName = document.getElementById('breadcrumb-name');

let currentProduct = null;
let quantity = 1;
let selectedOption = null; // Biến dùng chung cho cả Size (quần áo) hoặc Version (điện tử)

// Dữ liệu giả lập cho các tùy chọn
const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const TECH_VARIANTS = ['Tiêu chuẩn', 'Pro Edition', 'Limited']; // Giả lập các phiên bản

// --- MAIN RENDER FUNCTION ---
function renderDetail(product) {
    if (!product) {
        detailContainer.innerHTML = '<p>Không tìm thấy sản phẩm!</p>';
        return;
    }
    
    currentProduct = product;
    breadcrumbName.innerText = product.name;
    document.title = `${product.name} - Chi tiết`;
    selectedOption = null; // Reset lựa chọn

    const formattedPrice = Number(product.price).toLocaleString('vi-VN');
    const isClothing = product.category === 'Quần áo';

    // 1. TẠO HTML CHO PHẦN CHỌN (SIZE hoặc PHIÊN BẢN)
    let optionsHtml = '';
    
    if (isClothing) {
        // --- GIAO DIỆN QUẦN ÁO (UNIQLO) ---
        const sizeItems = SIZES.map(s => 
            `<div class="size-option" onclick="selectOption(this, '${s}')">${s}</div>`
        ).join('');

        optionsHtml = `
            <div class="clothing-style">
                <div style="margin-bottom:20px;">
                    <span style="font-weight:600; display:block; margin-bottom:10px;">Kích cỡ: <span id="opt-text" style="font-weight:normal">Chọn</span></span>
                    <div class="size-list">${sizeItems}</div>
                </div>
            </div>
        `;
    } else {
        // --- GIAO DIỆN ĐỒ ĐIỆN TỬ (TECH) ---
        const variantItems = TECH_VARIANTS.map(v => 
            `<div class="variant-option" onclick="selectOption(this, '${v}')">${v}</div>`
        ).join('');

        optionsHtml = `
            <div class="elec-style">
                <div class="option-group">
                    <div class="option-label">Màu sắc / Phiên bản</div>
                    <div class="variant-list">${variantItems}</div>
                    <div style="margin-top:5px; font-size:0.85rem; color:#666">Đang chọn: <span id="opt-text" style="font-weight:bold">Chưa chọn</span></div>
                </div>
            </div>
        `;
    }

    // 2. TẠO HTML CHO NÚT MUA HÀNG
    let buttonsHtml = '';
    
    if (isClothing) {
        // --- SỬA ĐOẠN NÀY: THÊM 2 NÚT CHO QUẦN ÁO ---
        buttonsHtml = `
            <div class="clothing-btns">
                <button class="btn btn-uni-add" onclick="addToCartDetail(true)">
                    THÊM VÀO GIỎ
                </button>
                <button class="btn btn-uni-buy" onclick="buyNow()">
                    MUA NGAY
                </button>
            </div>
        `;
    } else {
        // Nút kiểu Điện tử (Giữ nguyên)
        buttonsHtml = `
            <div class="elec-style elec-buttons">
                <button class="btn btn-elec-buy" onclick="buyNow()" style="flex:1; padding:12px; font-weight:bold;">
                    MUA NGAY
                </button>
                <button class="btn btn-elec-add" onclick="addToCartDetail(true)" style="flex:1; padding:12px; font-weight:bold;">
                    THÊM VÀO GIỎ HÀNG
                </button>
            </div>
        `;
    }

    // 3. RENDER TỔNG THỂ
    detailContainer.innerHTML = `
        <div class="detail-image">
            <img src="${product.image}" alt="${product.name}">
        </div>
        
        <div class="detail-info">
            <h1 style="margin-top:0;">${product.name}</h1>
            <div style="font-size:0.9rem; color:#666; margin-bottom:10px;">Mã SP: ${product.id} | Thương hiệu: HuuHoa</div>
            
            <p class="detail-price">${formattedPrice} ₫</p>
            
            ${optionsHtml}

            <div style="margin-top: 15px;">
                <label style="font-weight:600; display:block; margin-bottom:5px; font-size:0.9rem;">Số lượng:</label>
                <div class="quantity-selector">
                    <button onclick="changeQty(-1)">-</button>
                    <input type="text" id="qty-input" value="1" readonly>
                    <button onclick="changeQty(1)">+</button>
                </div>
            </div>

            ${buttonsHtml}

            <hr style="margin: 30px 0; border:0; border-top:1px solid #eee;">
            
            <h3>Mô tả sản phẩm</h3>
            <p class="detail-desc">${product.description || 'Chưa có mô tả.'}</p>
        </div>
    `;
}

// --- HÀM CHỌN OPTION (SIZE HOẶC VERSION) ---
function selectOption(element, value) {
    // Xóa class selected cũ
    document.querySelectorAll('.size-option, .variant-option').forEach(el => el.classList.remove('selected'));
    
    // Thêm class vào element được click
    element.classList.add('selected');
    selectedOption = value;
    
    // Cập nhật text hiển thị
    const textEl = document.getElementById('opt-text');
    if(textEl) textEl.innerText = value;
}

function updateCartBadge() {
    const badge = document.getElementById('cart-badge');
    if (!badge) return;
    const cart = JSON.parse(localStorage.getItem('my_cart')) || [];
    const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
    if (totalQty > 0) {
        badge.style.display = 'inline-block';
        badge.innerText = totalQty;
    } else {
        badge.style.display = 'none';
    }
}

// --- LOGIC GIỎ HÀNG ---
function addToCartDetail(isAlert = true) {
    const user = JSON.parse(localStorage.getItem('user_login'));
    
    // 1. KIỂM TRA ĐĂNG NHẬP (MỚI)
    if (!user) {
        alert("Bạn cần đăng nhập để thực hiện chức năng này!");
        window.location.href = 'login.html';
        return;
    }

    // 2. Kiểm tra Admin
    if(user.role === 'admin') {
        alert('Admin không được mua hàng!');
        return;
    }

    // 3. Kiểm tra chọn Option (Size/Version)
    if (!selectedOption) {
        const msg = currentProduct.category === 'Quần áo' ? 'Vui lòng chọn Kích cỡ!' : 'Vui lòng chọn Phiên bản!';
        alert(msg);
        return;
    }

    let cart = JSON.parse(localStorage.getItem('my_cart')) || [];
    const cartItemId = `${currentProduct.id}-${selectedOption}`;
    const existingItem = cart.find(item => item.cartItemId == cartItemId);

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({ 
            ...currentProduct, 
            quantity: quantity,
            selectedSize: selectedOption, 
            cartItemId: cartItemId
        });
    }

    localStorage.setItem('my_cart', JSON.stringify(cart));
    updateCartBadge();
    
    if(isAlert) {
        alert(`Đã thêm "${currentProduct.name} (${selectedOption})" vào giỏ!`);
    }
}

function buyNow() {
    const user = JSON.parse(localStorage.getItem('user_login'));
    
    // 1. Kiểm tra đăng nhập
    if (!user) {
        alert("Vui lòng đăng nhập để mua ngay!");
        window.location.href = 'login.html';
        return;
    }

    if(user.role === 'admin') {
        alert('Admin không được mua hàng!');
        return;
    }

    // 2. Kiểm tra chọn Size/Phiên bản
    if (!selectedOption) {
        const msg = currentProduct.category === 'Quần áo' ? 'Vui lòng chọn Kích cỡ!' : 'Vui lòng chọn Phiên bản!';
        alert(msg);
        return;
    }
    
    // 3. TẠO GIỎ HÀNG TẠM THỜI (Chỉ chứa 1 sản phẩm này)
    const item = { 
        ...currentProduct, 
        quantity: quantity, 
        selectedSize: selectedOption, 
        cartItemId: `${currentProduct.id}-${selectedOption}`
    };

    // Lưu vào localStorage tên là 'temp_cart'
    localStorage.setItem('temp_cart', JSON.stringify([item]));
    
    // Đánh dấu đây là hành động Mua ngay
    localStorage.setItem('checkout_type', 'buynow');

    // Chuyển trang
    window.location.href = 'checkout.html';
}

function changeQty(change) {
    const input = document.getElementById('qty-input');
    let newVal = quantity + change;
    if (newVal < 1) newVal = 1;
    quantity = newVal;
    input.value = quantity;
}

// Giữ nguyên phần render Related và Init
function renderRelated(products) {
    if(!currentProduct) return;
    const related = products.filter(p => p.category === currentProduct.category && p.id != currentProduct.id).slice(0, 4);
    if(related.length === 0) { relatedList.innerHTML = '<p>Không có sản phẩm liên quan.</p>'; return; }
    relatedList.innerHTML = related.map(p => `
        <div class="product-card">
            <a href="product_detail.html?id=${p.id}"><img src="${p.image}" style="height:180px; width:100%; object-fit:cover;"></a>
            <div class="product-info">
                <a href="product_detail.html?id=${p.id}"><h4 style="font-size:1rem;">${p.name}</h4></a>
                <p style="color:#d32f2f; font-weight:bold;">${Number(p.price).toLocaleString()} ₫</p>
            </div>
        </div>
    `).join('');
}

async function init() {
    if (!productId) return;
    try {
        const res = await fetch('http://localhost:3000/products');
        const data = await res.json();
        const product = data.find(p => String(p.id) === String(productId));
        renderDetail(product);
        renderRelated(data);
    } catch (error) { console.error(error); }
}

const userLogin = JSON.parse(localStorage.getItem('user_login'));
const nav = document.querySelector('.main-nav');
if (userLogin && nav) {
    if (!nav.innerHTML.includes('cart.html')) {
         nav.innerHTML += `
            <a href="cart.html" style="position: relative;">
                Giỏ hàng <span id="cart-badge" class="cart-badge" style="display:none">0</span>
            </a>
            <a href="profile.html">Chào, ${userLogin.fullname}</a>
        `;
    }
    // Gọi hàm khi load trang
    updateCartBadge();
} else if (nav && !nav.innerHTML.includes('login.html')) {
    nav.innerHTML += `<a href="login.html">Đăng nhập</a>`;
}

init();