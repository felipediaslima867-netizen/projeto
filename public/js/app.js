// =====================================================
// public/js/app.js — Lógica Principal do Front-End
// =====================================================
// - Renderização de cards dos e-books
// - Filtro por categoria
// - Animações GSAP (stagger, hover magnético)
// - Modal de pagamento com QR Code Pix
// =====================================================

// ── Aguarda todos os recursos carregarem ──────────
document.addEventListener("DOMContentLoaded", () => {
  initApp();
});

// ── Estado da aplicação ───────────────────────────
let currentCategory = "Todos";
let currentPage = 1;
const ITEMS_PER_PAGE = 30;
let isLoading = false;

// ── Elementos do DOM ──────────────────────────────
const grid = document.getElementById("ebooks-grid");
const categoryNav = document.getElementById("category-nav");
const searchInput = document.getElementById("search-input");
const modal = document.getElementById("payment-modal");
const modalContent = document.getElementById("modal-content");
const closeModalBtn = document.getElementById("close-modal");
const resultCount = document.getElementById("result-count");
const loadMoreBtn = document.getElementById("load-more-btn");

// ── Inicialização ─────────────────────────────────
function initApp() {
  renderCategoryNav();
  renderBooks();
  setupSearch();
  setupModal();
  animateHero();
}

// ── Animação do Hero com GSAP ─────────────────────
function animateHero() {
  if (typeof gsap === "undefined") return;

  const tl = gsap.timeline();

  tl.from(".hero-badge", {
    opacity: 0,
    y: -20,
    duration: 0.6,
    ease: "power3.out",
  })
    .from(".hero-title", {
      opacity: 0,
      y: 40,
      duration: 0.8,
      ease: "power3.out",
    }, "-=0.3")
    .from(".hero-subtitle", {
      opacity: 0,
      y: 20,
      duration: 0.6,
      ease: "power3.out",
    }, "-=0.4")
    .from(".hero-stats .stat-item", {
      opacity: 0,
      y: 20,
      stagger: 0.12,
      duration: 0.5,
      ease: "power2.out",
    }, "-=0.3")
    .from("#category-nav", {
      opacity: 0,
      y: 15,
      duration: 0.5,
      ease: "power2.out",
    }, "-=0.2");
}

// ── Renderiza botões de categorias ────────────────
function renderCategoryNav() {
  const allCategories = ["Todos", ...window.CATEGORIES];

  categoryNav.innerHTML = allCategories
    .map((cat) => {
      const color = cat === "Todos" ? "#ffffff" : window.CATEGORY_COLORS[cat] || "#fff";
      const isActive = cat === currentCategory;
      return `
      <button
        class="cat-btn ${isActive ? "active" : ""}"
        data-category="${cat}"
        style="${isActive ? `--cat-color: ${color}; border-color: ${color}; color: ${color};` : ""}"
        onclick="selectCategory('${cat}', '${color}')"
      >
        ${cat}
      </button>`;
    })
    .join("");

  // Animação dos botões de categoria
  if (typeof gsap !== "undefined") {
    gsap.from(".cat-btn", {
      opacity: 0,
      scale: 0.85,
      stagger: 0.04,
      duration: 0.4,
      ease: "back.out(1.7)",
    });
  }
}

// ── Seleciona categoria ────────────────────────────
function selectCategory(cat, color) {
  currentCategory = cat;
  currentPage = 1;

  // Atualiza botões ativos
  document.querySelectorAll(".cat-btn").forEach((btn) => {
    btn.classList.remove("active");
    btn.removeAttribute("style");
  });
  const activeBtn = document.querySelector(`[data-category="${cat}"]`);
  if (activeBtn) {
    activeBtn.classList.add("active");
    activeBtn.style.cssText = `--cat-color: ${color}; border-color: ${color}; color: ${color};`;
  }

  // Transição suave com GSAP
  if (typeof gsap !== "undefined") {
    gsap.to("#ebooks-grid", {
      opacity: 0,
      y: 10,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => {
        renderBooks();
        gsap.to("#ebooks-grid", {
          opacity: 1,
          y: 0,
          duration: 0.35,
          ease: "power2.out",
        });
      },
    });
  } else {
    renderBooks();
  }
}

// ── Filtra e retorna livros ────────────────────────
function getFilteredBooks(searchTerm = "") {
  let books = window.EBOOKS;

  if (currentCategory !== "Todos") {
    books = books.filter((b) => b.category === currentCategory);
  }

  if (searchTerm.trim()) {
    const q = searchTerm.toLowerCase();
    books = books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }

  return books;
}

// ── Renderiza grid de cards ────────────────────────
function renderBooks(append = false) {
  const searchTerm = searchInput ? searchInput.value : "";
  const allFiltered = getFilteredBooks(searchTerm);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageBooks = allFiltered.slice(0, currentPage * ITEMS_PER_PAGE);

  // Atualiza contador
  if (resultCount) {
    resultCount.textContent = `${allFiltered.length} e-books encontrados`;
  }

  // Exibe/oculta botão "carregar mais"
  if (loadMoreBtn) {
    if (pageBooks.length < allFiltered.length) {
      loadMoreBtn.classList.remove("hidden");
    } else {
      loadMoreBtn.classList.add("hidden");
    }
  }

  if (!append) {
    grid.innerHTML = "";
  }

  if (allFiltered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full flex flex-col items-center py-20 text-gray-400">
        <i data-lucide="search-x" class="w-16 h-16 mb-4 opacity-30"></i>
        <p class="text-xl font-semibold">Nenhum e-book encontrado</p>
        <p class="text-sm mt-2 opacity-60">Tente outro termo ou categoria</p>
      </div>`;
    if (typeof lucide !== "undefined") lucide.createIcons();
    return;
  }

  const newBooks = append ? allFiltered.slice(start, currentPage * ITEMS_PER_PAGE) : pageBooks;
  const fragment = document.createDocumentFragment();

  newBooks.forEach((book) => {
    const card = createBookCard(book);
    fragment.appendChild(card);
  });

  grid.appendChild(fragment);

  // Re-renderiza ícones Lucide
  if (typeof lucide !== "undefined") lucide.createIcons();

  // Animação staggered GSAP para os novos cards
  if (typeof gsap !== "undefined") {
    const cards = append
      ? grid.querySelectorAll(`.ebook-card:nth-last-child(-n+${newBooks.length})`)
      : grid.querySelectorAll(".ebook-card");

    gsap.from(cards, {
      opacity: 0,
      y: 40,
      scale: 0.95,
      stagger: 0.06,
      duration: 0.5,
      ease: "power3.out",
      clearProps: "all",
    });
  }

  // Ativa efeito magnético nos cards
  setupMagneticEffect();
}

// ── Cria elemento do card ──────────────────────────
function createBookCard(book) {
  const card = document.createElement("div");
  card.className = "ebook-card glass-card group cursor-pointer";
  card.setAttribute("data-id", book.id);

  card.innerHTML = `
    <div class="card-image-wrap">
      <img
        src="${book.cover}"
        alt="${book.title}"
        loading="lazy"
        class="card-cover"
        onerror="this.src='https://picsum.photos/seed/fallback${book.id}/400/560'"
      />
      <div class="card-overlay">
        <span class="card-badge" style="background: ${book.categoryColor}22; color: ${book.categoryColor}; border: 1px solid ${book.categoryColor}44;">
          ${book.category}
        </span>
      </div>
      <div class="card-shine"></div>
    </div>
    <div class="card-body">
      <h3 class="card-title">${book.title}</h3>
      <p class="card-desc">${book.description}</p>
      <div class="card-footer">
        <span class="card-price">
          <span class="price-label">R$</span>
          <span class="price-value">5,90</span>
        </span>
        <button
          class="buy-btn magnetic-btn"
          onclick="openPaymentModal(${book.id})"
          data-id="${book.id}"
        >
          <i data-lucide="shopping-cart" class="w-4 h-4"></i>
          Comprar
        </button>
      </div>
    </div>
  `;

  return card;
}

// ── Efeito Magnético GSAP nos botões ──────────────
function setupMagneticEffect() {
  if (typeof gsap === "undefined") return;

  document.querySelectorAll(".magnetic-btn, .ebook-card").forEach((el) => {
    el.addEventListener("mousemove", (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const strength = el.classList.contains("ebook-card") ? 0.08 : 0.3;

      gsap.to(el, {
        x: x * strength,
        y: y * strength,
        duration: 0.4,
        ease: "power2.out",
      });
    });

    el.addEventListener("mouseleave", () => {
      gsap.to(el, {
        x: 0,
        y: 0,
        duration: 0.5,
        ease: "elastic.out(1, 0.4)",
      });
    });
  });
}

// ── Busca ──────────────────────────────────────────
function setupSearch() {
  if (!searchInput) return;
  let searchTimer;
  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      currentPage = 1;
      renderBooks();
    }, 350);
  });
}

// ── Carrega mais livros ────────────────────────────
function loadMore() {
  currentPage++;
  renderBooks(true);
}

// ── Modal de Pagamento ─────────────────────────────
function setupModal() {
  if (!closeModalBtn) return;

  closeModalBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

function openModal() {
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  if (typeof gsap !== "undefined") {
    gsap.fromTo(
      modalContent,
      { opacity: 0, scale: 0.9, y: 30 },
      { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: "back.out(1.5)" }
    );
  }
}

function closeModal() {
  if (typeof gsap !== "undefined") {
    gsap.to(modalContent, {
      opacity: 0,
      scale: 0.9,
      y: 20,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => {
        modal.classList.add("hidden");
        document.body.style.overflow = "";
        resetModal();
      },
    });
  } else {
    modal.classList.add("hidden");
    document.body.style.overflow = "";
    resetModal();
  }
}

function resetModal() {
  document.getElementById("modal-step-form").classList.remove("hidden");
  document.getElementById("modal-step-loading").classList.add("hidden");
  document.getElementById("modal-step-qr").classList.add("hidden");
  document.getElementById("modal-step-error").classList.add("hidden");
}

// ── Abre modal de compra ───────────────────────────
function openPaymentModal(ebookId) {
  const book = window.EBOOKS.find((b) => b.id === ebookId);
  if (!book) return;

  // Preenche dados do modal
  document.getElementById("modal-book-cover").src = book.cover;
  document.getElementById("modal-book-title").textContent = book.title;
  document.getElementById("modal-book-category").textContent = book.category;
  document.getElementById("modal-book-price").textContent = "R$ 5,90";

  // Armazena id do livro no botão de confirmar
  document.getElementById("confirm-payment-btn").dataset.ebookId = ebookId;

  resetModal();
  openModal();
}

// ── Confirmar pagamento e gerar QR Code ───────────
document.addEventListener("click", async (e) => {
  const btn = e.target.closest("#confirm-payment-btn");
  if (!btn) return;

  const ebookId = parseInt(btn.dataset.ebookId);
  const book = window.EBOOKS.find((b) => b.id === ebookId);
  if (!book) return;

  const buyerName = document.getElementById("buyer-name")?.value.trim() || "Comprador";
  const buyerEmail = document.getElementById("buyer-email")?.value.trim() || "";

  // Mostra loading
  document.getElementById("modal-step-form").classList.add("hidden");
  document.getElementById("modal-step-loading").classList.remove("hidden");

  try {
    // ── Chamada ao backend para criar cobrança Pix ──
    const response = await fetch("/api/create-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ebookId,
        title: book.title,
        price: book.price,
        buyerName,
        buyerEmail,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Erro ao gerar pagamento.");
    }

    // ── Exibe QR Code ──
    document.getElementById("modal-step-loading").classList.add("hidden");
    document.getElementById("modal-step-qr").classList.remove("hidden");

    // QR Code: prefere base64, fallback para URL
    const qrImg = document.getElementById("qr-code-img");
    if (data.qrcodeBase64) {
      qrImg.src = `data:image/png;base64,${data.qrcodeBase64}`;
    } else if (data.qrcode) {
      qrImg.src = data.qrcode;
    } else {
      qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(data.copyPaste || "PIX")}`;
    }

    // Pix copia e cola
    if (data.copyPaste) {
      document.getElementById("pix-copy-paste").value = data.copyPaste;
      document.getElementById("pix-copy-section").classList.remove("hidden");
    }

    // Inicia countdown de expiração
    startExpirationTimer(data.expiresAt || 3600);

    // Animação do QR Code
    if (typeof gsap !== "undefined") {
      gsap.from("#qr-code-img", {
        opacity: 0,
        scale: 0.7,
        duration: 0.5,
        ease: "back.out(1.7)",
      });
    }
  } catch (err) {
    console.error("Erro no pagamento:", err);
    document.getElementById("modal-step-loading").classList.add("hidden");
    document.getElementById("modal-step-error").classList.remove("hidden");
    document.getElementById("error-message").textContent =
      err.message || "Erro desconhecido. Tente novamente.";
  }
});

// ── Copiar Pix Copia e Cola ────────────────────────
function copyPixCode() {
  const input = document.getElementById("pix-copy-paste");
  if (!input) return;
  navigator.clipboard.writeText(input.value).then(() => {
    const btn = document.getElementById("copy-pix-btn");
    const originalHTML = btn.innerHTML;
    btn.innerHTML = `<i data-lucide="check" class="w-4 h-4"></i> Copiado!`;
    if (typeof lucide !== "undefined") lucide.createIcons();
    setTimeout(() => {
      btn.innerHTML = originalHTML;
      if (typeof lucide !== "undefined") lucide.createIcons();
    }, 2500);
  });
}

// ── Timer de expiração do Pix ──────────────────────
let expirationInterval = null;
function startExpirationTimer(seconds) {
  const timerEl = document.getElementById("pix-timer");
  if (!timerEl) return;

  if (expirationInterval) clearInterval(expirationInterval);
  let remaining = seconds;

  function update() {
    const m = Math.floor(remaining / 60).toString().padStart(2, "0");
    const s = (remaining % 60).toString().padStart(2, "0");
    timerEl.textContent = `${m}:${s}`;
    if (remaining <= 0) {
      clearInterval(expirationInterval);
      timerEl.textContent = "Expirado";
      timerEl.classList.add("text-red-400");
    }
    remaining--;
  }

  update();
  expirationInterval = setInterval(update, 1000);
}

// ── Exporta funções globais usadas no HTML ────────
window.selectCategory = selectCategory;
window.openPaymentModal = openPaymentModal;
window.copyPixCode = copyPixCode;
window.loadMore = loadMore;
window.closeModal = closeModal;
