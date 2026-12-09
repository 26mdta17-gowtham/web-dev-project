/* ============================================================
   SoleStyle — storefront logic
   ============================================================ */
(function () {
  "use strict";

  var IMG_BASE = "public/images/";
  var CART_KEY = "solestyle_cart_v1";
  var ZOOM = 2.4;

  var products = window.PRODUCTS || [];
  var SIZES = window.SIZES || [];
  var CUSTOM_OPTIONS = {
    laces: [
      { id: "charcoal", label: "Charcoal", color: "#343434", price: 0 },
      { id: "bone", label: "Bone", color: "#e7dfcf", price: 0 },
      { id: "cobalt", label: "Cobalt", color: "#3459a6", price: 0 },
      { id: "vermilion", label: "Vermilion", color: "#b44738", price: 0 }
    ],
    insole: [
      { id: "cloud", label: "Cloud", color: "#dedbd3", price: 0 },
      { id: "citron", label: "Citron", color: "#d1cf75", price: 0 },
      { id: "clay", label: "Clay", color: "#bb715a", price: 0 }
    ],
    material: [
      { id: "standard", label: "Original", price: 0 },
      { id: "suede", label: "Suede overlay", price: 12 },
      { id: "reflective", label: "Reflective weave", price: 16 }
    ],
    charm: [
      { id: "none", label: "No charm", mark: "", price: 0 },
      { id: "star", label: "Star charm", mark: "✦", price: 6 },
      { id: "bead", label: "Brass bead", mark: "●", price: 8 }
    ]
  };
  var CUSTOM_PREVIEW_GEOMETRY = {
    aether: {
      viewBox: "400 310 360 190",
      charmAnchor: { x: 0.55, y: 0.38 },
      lacePaths: [
        "M433 350 C447 355 459 367 474 375 L489 365 C496 362 505 376 516 385 L533 376 C540 375 549 389 560 398 L578 387 C585 385 594 400 605 409 L622 398 C629 396 638 411 649 420 L665 409 C672 408 681 423 694 432",
        "M447 367 C460 373 471 385 486 393 L501 382 C508 379 518 393 529 402 L546 392 C553 390 562 405 574 414 L591 403 C598 401 607 416 619 425 L636 414 C643 412 652 427 664 435 L680 425 C687 424 695 438 706 447"
      ]
    },
    onyx: {
      viewBox: "400 350 360 190",
      charmAnchor: { x: 0.54, y: 0.39 },
      lacePaths: [
        "M433 385 C447 390 459 402 474 410 L489 400 C496 397 505 411 516 420 L533 411 C540 410 549 424 560 433 L578 422 C585 420 594 435 605 444 L622 433 C629 431 638 446 649 455 L665 444 C672 443 681 458 694 467",
        "M447 402 C460 408 471 420 486 428 L501 417 C508 414 518 428 529 437 L546 427 C553 425 562 440 574 449 L591 438 C598 436 607 451 619 460 L636 449 C643 447 652 462 664 470 L680 460 C687 459 695 473 706 482"
      ]
    },
    sierra: {
      viewBox: "380 325 360 190",
      charmAnchor: { x: 0.55, y: 0.41 },
      lacePaths: [
        "M433 368 C447 373 459 385 474 393 L489 383 C496 380 505 394 516 403 L533 394 C540 393 549 407 560 416 L578 405 C585 403 594 418 605 427 L622 416 C629 414 638 429 649 438 L665 427 C672 426 681 441 694 450",
        "M447 385 C460 391 471 403 486 411 L501 400 C508 397 518 411 529 420 L546 410 C553 408 562 423 574 432 L591 421 C598 419 607 434 619 443 L636 432 C643 430 652 445 664 453 L680 443 C687 442 695 456 706 465"
      ]
    }
  };
  var DEFAULT_CUSTOM_PREVIEW_GEOMETRY = CUSTOM_PREVIEW_GEOMETRY.onyx;
  var byId = {};
  products.forEach(function (p) { byId[p.id] = p; });

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function money(n) { return "$" + n.toFixed(0); }
  async function ensureAuthenticated(promptForLogin) {
    try {
      var response = await fetch('/api/auth/session');
      if (response.status === 401) {
        localStorage.removeItem('solestyle_user');
        if (promptForLogin) {
          showConfirmModal('Please log in before adding products to your cart.', 'Log In', function () {
            window.location.href = 'auth.html';
          });
        } else {
          window.location.href = 'auth.html';
        }
        return false;
      }
      if (!response.ok) {
        toast('Unable to verify your login. Please try again.');
        return false;
      }
      var data = await response.json();
      localStorage.setItem('solestyle_user', JSON.stringify(data.user));
      return true;
    } catch (error) {
      toast('Unable to connect to the server. Please try again.');
      return false;
    }
  }
  function heroImage(p) {
    return p.featured ? IMG_BASE + p.dir + "/00.png" : IMG_BASE + p.image;
  }
  function frameSrc(p, i) {
    var n = i < 10 ? "0" + i : "" + i;
    return IMG_BASE + p.dir + "/" + n + ".png";
  }

  /* ---------- cart state ---------- */
  var cart = load().map(function (item) {
    item.basePrice = item.basePrice || (byId[item.id] ? byId[item.id].price : item.price);
    item.customization = normalizeCustomization(item.customization);
    item.price = item.basePrice + customizationCost(item.customization);
    return item;
  });
  var customizerContext = null;
  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(saved) ? saved : [];
    }
    catch (e) { return []; }
  }
  function persist() { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
  function cartCount() { return cart.reduce(function (s, i) { return s + i.qty; }, 0); }
  function cartTotal() { return cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0); }

  function defaultCustomization() {
    return { laces: "charcoal", insole: "cloud", material: "standard", charm: "none" };
  }

  function normalizeCustomization(value) {
    var defaults = defaultCustomization();
    value = value || {};
    Object.keys(defaults).forEach(function (group) {
      if (optionFor(group, value[group])) defaults[group] = value[group];
    });
    return defaults;
  }

  function optionFor(group, id) {
    return (CUSTOM_OPTIONS[group] || []).find(function (option) { return option.id === id; }) || CUSTOM_OPTIONS[group][0];
  }

  function customizationCost(customization) {
    return optionFor("material", customization.material).price + optionFor("charm", customization.charm).price;
  }

  function addToCart(productId, size, customization) {
    var p = byId[productId];
    var selectedCustomization = normalizeCustomization(customization);
    var key = productId + "-" + size + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
    cart.push({
      key: key,
      id: productId,
      name: p.name,
      size: size,
      basePrice: p.price,
      price: p.price + customizationCost(selectedCustomization),
      customization: selectedCustomization,
      qty: 1,
      img: heroImage(p)
    });
    persist();
    syncCartBadge();
    renderCart();
    return key;
  }
  function setQty(key, delta) {
    var item = cart.find(function (i) { return i.key === key; });
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter(function (i) { return i.key !== key; });
    persist(); syncCartBadge(); renderCart();
  }
  function removeItem(key) {
    cart = cart.filter(function (i) { return i.key !== key; });
    persist(); syncCartBadge(); renderCart();
  }

  function customizationGroupHTML(group, title) {
    var options = CUSTOM_OPTIONS[group];
    return '<fieldset class="customizer-option-group"><legend>' + title + '</legend>' +
      '<div class="customizer-option-list" role="group" aria-label="' + title + '">' +
      options.map(function (option) {
        return '<button type="button" class="customizer-choice" data-customizer-group="' + group + '" data-customizer-value="' + option.id + '" aria-pressed="false">' +
          (option.color ? '<span class="customizer-choice-color" style="--choice-color:' + option.color + '"></span>' : '') +
          '<span>' + option.label + '</span>' +
          (option.price ? '<small>+$' + option.price + '</small>' : '') +
          '</button>';
      }).join("") + '</div></fieldset>';
  }

  function openCustomizationStudio(context) {
    customizerContext = context;
    $("#customizerTitle").textContent = context.mode === "cart" ? "Personalize your pair." : "Make it yours.";
    $("#customizerProductField").hidden = context.mode !== "home";
    $("#customizerSizeField").hidden = context.mode !== "home";
    $("#customizerProduct").innerHTML = products.map(function (product) {
      return '<option value="' + product.id + '">' + product.name + '</option>';
    }).join("");
    $("#customizerProduct").value = context.productId;
    $("#customizerSizes").innerHTML = SIZES.map(function (size) {
      return '<button type="button" data-customizer-size="' + size + '" aria-pressed="' + (context.size === size ? "true" : "false") + '">' + size + '</button>';
    }).join("");
    $("#customizerOptions").innerHTML =
      customizationGroupHTML("laces", "Lace color") +
      customizationGroupHTML("insole", "Insole color") +
      customizationGroupHTML("material", "Material upgrade") +
      customizationGroupHTML("charm", "Charm");
    updateCustomizationPreview();
    $("#customizerOverlay").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function updateCustomizationPreview() {
    if (!customizerContext) return;
    var product = byId[customizerContext.productId];
    var customization = customizerContext.customization;
    var laces = optionFor("laces", customization.laces);
    var insole = optionFor("insole", customization.insole);
    var material = optionFor("material", customization.material);
    var charm = optionFor("charm", customization.charm);
    var preview = $("#customizerPreview");
    var geometry = CUSTOM_PREVIEW_GEOMETRY[product.id] || DEFAULT_CUSTOM_PREVIEW_GEOMETRY;

    $("#customizerShoeImage").src = heroImage(product);
    $("#customizerShoeImage").alt = product.name + " customization preview";
    $("#customizerLaceImage").setAttribute("href", heroImage(product));
    $("#customizerLaceArt").setAttribute("viewBox", geometry.viewBox);
    $("#customizerLaceArt").setAttribute("aria-label", "Magnified " + product.name + " laces in " + laces.label);
    $("#customizerLaceZoom").style.setProperty("--lace-color", laces.color);
    $("#customizerLaceName").textContent = laces.label + " laces";
    $("#laceTraceShadowOne").setAttribute("d", geometry.lacePaths[0]);
    $("#laceTraceColorOne").setAttribute("d", geometry.lacePaths[0]);
    $("#laceTraceShadowTwo").setAttribute("d", geometry.lacePaths[1]);
    $("#laceTraceColorTwo").setAttribute("d", geometry.lacePaths[1]);
    $("#customizerInsoleZoom").style.setProperty("--insole-color", insole.color);
    preview.dataset.material = material.id;
    preview.dataset.charm = charm.id;
    window.dispatchEvent(new CustomEvent("customizer:preview", {
      detail: { charm: charm.id, anchor: geometry.charmAnchor }
    }));
    $("#customizerInsoleName").textContent = insole.label;
    $("#customizerMaterialName").textContent = material.label;
    $("#customizerPrice").textContent = "+" + money(customizationCost(customization));
    $("#customizerDone").textContent = customizerContext.mode === "home" ? "Done · Add to Cart" : "Done · Go to Cart";
    Array.prototype.forEach.call($("#customizerOptions").querySelectorAll("[data-customizer-group]"), function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-customizer-value") === customization[button.getAttribute("data-customizer-group")] ? "true" : "false");
    });
    Array.prototype.forEach.call($("#customizerSizes").querySelectorAll("[data-customizer-size]"), function (button) {
      button.setAttribute("aria-pressed", button.getAttribute("data-customizer-size") === customizerContext.size ? "true" : "false");
    });
    $("#customizerSizeError").hidden = true;
  }

  function saveStudioCustomization() {
    if (!customizerContext || customizerContext.mode !== "cart") return;
    var item = cart.find(function (entry) { return entry.key === customizerContext.key; });
    if (!item) return;
    item.customization = normalizeCustomization(customizerContext.customization);
    item.price = item.basePrice + customizationCost(item.customization);
    persist();
    syncCartBadge();
    renderCart();
  }

  async function completeCustomization() {
    if (!customizerContext) return;
    if (customizerContext.mode === "home") {
      if (!customizerContext.size) {
        $("#customizerSizeError").hidden = false;
        return;
      }
      if (!(await ensureAuthenticated(true))) return;
      addToCart(customizerContext.productId, customizerContext.size, customizerContext.customization);
    } else {
      saveStudioCustomization();
    }
    var product = byId[customizerContext.productId];
    $("#customizerOverlay").hidden = true;
    customizerContext = null;
    closeDetail();
    openCart();
    toast(product.name + " customization saved in your cart");
  }

  function closeCustomizationStudio() {
    var returnToCart = customizerContext && customizerContext.mode === "cart";
    $("#customizerOverlay").hidden = true;
    customizerContext = null;
    if (returnToCart) {
      closeDetail();
      openCart();
    } else {
      document.body.style.overflow = "";
    }
  }

  function syncCartBadge() {
    var el = $("#cartCount");
    var c = cartCount();
    el.textContent = c;
    el.classList.toggle("show", c > 0);
  }

  /* ---------- product cards ---------- */
  function cardHTML(p) {
    return (
      '<article class="card" data-id="' + p.id + '" tabindex="0" role="button" aria-label="View ' + p.name + '">' +
      '<div class="card-media">' +
      (p.featured ? '<span class="badge-360"><span class="dot"></span>360° View</span>' : "") +
      '<img src="' + heroImage(p) + '" alt="' + p.name + ' — ' + p.colorway + '" loading="lazy" />' +
      "</div>" +
      '<div class="card-info">' +
      '<span class="card-cat">' + p.category + "</span>" +
      '<span class="card-name">' + p.name + "</span>" +
      '<div class="card-row">' +
      '<span class="card-color">' + p.colorway + "</span>" +
      '<span class="card-price">' + money(p.price) + "</span>" +
      "</div>" +
      "</div>" +
      "</article>"
    );
  }

  /* ---------- catalog & category filter ---------- */
  var activeCategory = "all";

  function filterCatalog(catId) {
    activeCategory = catId || "all";
    var pills = document.querySelectorAll(".cat-pill");
    Array.prototype.forEach.call(pills, function (p) {
      var isActive = p.getAttribute("data-cat") === activeCategory;
      p.classList.toggle("active", isActive);
      p.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    var grid = $("#catalogGrid");
    var list = activeCategory === "all"
      ? products
      : products.filter(function (p) { return p.collection === activeCategory; });

    grid.classList.remove("filtering");
    void grid.offsetWidth; // trigger CSS animation reflow
    grid.classList.add("filtering");

    if (!list.length) {
      grid.innerHTML =
        '<div class="catalog-empty">' +
        '<h3>No shoes found in this collection</h3>' +
        '<p>Try selecting another category or browse all shoes.</p>' +
        '</div>';
      return;
    }

    grid.innerHTML = list.map(cardHTML).join("");
    bindCardEvents(grid);
  }

  function bindCardEvents(container) {
    Array.prototype.forEach.call(container.querySelectorAll(".card"), function (c) {
      c.addEventListener("click", function () { openDetail(c.getAttribute("data-id")); });
      c.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDetail(c.getAttribute("data-id")); }
      });
    });
  }

  function renderGrids() {
    var feat = products.filter(function (p) { return p.featured; });
    var featGrid = $("#featuredGrid");
    featGrid.innerHTML = feat.map(cardHTML).join("");
    bindCardEvents(featGrid);

    filterCatalog("all");

    // Category pills click
    Array.prototype.forEach.call(document.querySelectorAll(".cat-pill"), function (pill) {
      pill.addEventListener("click", function () {
        filterCatalog(pill.getAttribute("data-cat"));
      });
    });

    // Navigation dropdown links click
    Array.prototype.forEach.call(document.querySelectorAll("[data-cat-link]"), function (link) {
      link.addEventListener("click", function () {
        var cat = link.getAttribute("data-cat-link");
        filterCatalog(cat);
      });
    });
  }

  /* ---------- product detail + viewer ---------- */
  var selectedSize = null;
  var currentProduct = null;

  function openDetail(id) {
    var p = byId[id];
    currentProduct = p;
    selectedSize = null;

    var framesCount = p.featured ? p.frames : 1;
    var stageImgs = "";
    for (var i = 0; i < framesCount; i++) {
      stageImgs += '<img data-frame="' + i + '" src="' + (p.featured ? frameSrc(p, i) : heroImage(p)) +
        '" alt="' + p.name + " view " + (i + 1) + '" class="' + (i === 0 ? "active" : "") + '" />';
    }

    var dots = "";
    if (p.featured) {
      for (var d = 0; d < framesCount; d++) dots += '<i class="' + (d === 0 ? "on" : "") + '"></i>';
    }

    var viewerControls = p.featured
      ? '<div class="spin-track">' +
      '<span class="spin-label">Spin</span>' +
      '<input type="range" class="spin-slider" min="0" max="' + (framesCount - 1) + '" value="0" step="1" aria-label="Rotate shoe" />' +
      '<div class="angle-dots" aria-hidden="true">' + dots + "</div>" +
      "</div>"
      : "";

    var hint = p.featured ? "Drag to rotate · hover to zoom" : "Hover to zoom";

    var sizeChips = SIZES.map(function (s) {
      return '<button class="size-chip" data-size="' + s + '">' + s + "</button>";
    }).join("");

    var specs = p.specs.map(function (row) {
      return '<div class="spec-row"><span>' + row[0] + "</span><span>" + row[1] + "</span></div>";
    }).join("");

    $("#detailBody").innerHTML =
      '<div class="viewer">' +
      '<div class="stage ' + (p.featured ? "grab" : "") + '" id="stage">' +
      stageImgs +
      '<div class="zoom-lens" id="zoomLens"></div>' +
      '<div class="zoom-result" id="zoomResult"></div>' +
      '<div class="viewer-hint" id="viewerHint">' + hint + "</div>" +
      "</div>" +
      viewerControls +
      "</div>" +
      '<div class="info">' +
      '<span class="info-cat">' + p.category + "</span>" +
      '<h2 id="detailName">' + p.name + "</h2>" +
      '<p class="info-tagline">' + p.tagline + "</p>" +
      '<div class="info-price">' + money(p.price) + "</div>" +
      '<p class="info-desc">' + p.description + "</p>" +
      '<div class="field-label">Select size (US)</div>' +
      '<div class="size-grid" id="sizeGrid">' + sizeChips + "</div>" +
      '<div class="specs">' + specs + "</div>" +
      '<div class="size-guide">' +
      '<p style="font-size: 0.85rem; color: var(--muted); margin-bottom: 16px; padding: 12px; background: var(--surface); border-radius: 8px;">' +
      '<strong>How to measure your shoe size:</strong><br>' +
      'Place your heel against a wall on a piece of paper. Mark where your longest toe ends. ' +
      'Measure the distance from the heel edge to the mark and match it with our sizing chart.' +
      '</p>' +
      '</div>' +
      '<div class="info-actions">' +
      '<p class="size-warn" id="sizeWarn"></p>' +
      '<button class="btn btn-primary btn-block btn-lg" id="addBtn">Add to Cart</button>' +
      "</div>" +
      "</div>";

    // size selection
    Array.prototype.forEach.call(document.querySelectorAll(".size-chip"), function (chip) {
      chip.addEventListener("click", function () {
        Array.prototype.forEach.call(document.querySelectorAll(".size-chip"), function (c) { c.classList.remove("selected"); });
        chip.classList.add("selected");
        selectedSize = chip.getAttribute("data-size");
        $("#sizeWarn").textContent = "";
      });
    });

    $("#addBtn").addEventListener("click", async function () {
      if (!selectedSize) { $("#sizeWarn").textContent = "Please choose a size first."; return; }
      if (!(await ensureAuthenticated(true))) return;
      var cartKey = addToCart(p.id, selectedSize);
      var cartItem = cart.find(function (item) { return item.key === cartKey; });
      closeDetail();
      openCustomizationStudio({
        mode: "cart",
        key: cartKey,
        productId: p.id,
        size: selectedSize,
        customization: cartItem.customization
      });
    });

    initViewer(p, framesCount);

    var ov = $("#detailOverlay");
    ov.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeDetail() {
    $("#detailOverlay").hidden = true;
    if ($("#cartOverlay").hidden) document.body.style.overflow = "";
  }

  /* ---------- 360 viewer + zoom ---------- */
  function initViewer(p, framesCount) {
    var stage = $("#stage");
    var imgs = stage.querySelectorAll("img[data-frame]");
    var slider = $(".spin-slider");
    var dots = stage.parentElement.querySelectorAll(".angle-dots i");
    var lens = $("#zoomLens");
    var result = $("#zoomResult");
    var hint = $("#viewerHint");

    var frame = 0;
    var dragging = false;
    var lastX = 0;
    var accum = 0;
    var hintHidden = false;

    function show(i) {
      frame = (i % framesCount + framesCount) % framesCount;
      imgs.forEach(function (im) { im.classList.toggle("active", +im.getAttribute("data-frame") === frame); });
      if (slider) slider.value = frame;
      if (dots.length) dots.forEach(function (dt, di) { dt.classList.toggle("on", di === frame); });
    }

    function hideHintOnce() {
      if (!hintHidden) { hint.style.opacity = "0"; hintHidden = true; }
    }

    // slider control
    if (slider) {
      slider.addEventListener("input", function () { show(+slider.value); hideHintOnce(); });
    }

    // ----- rotate via drag (featured only) -----
    if (framesCount > 1) {
      stage.addEventListener("pointerdown", function (e) {
        dragging = true;
        lastX = e.clientX;
        accum = 0;
        stage.classList.add("grabbing");
        hideZoom();
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener("pointerup", function (e) {
        dragging = false;
        stage.classList.remove("grabbing");
        try { stage.releasePointerCapture(e.pointerId); } catch (err) { }
      });
    }

    // ----- combined move: drag rotates, hover zooms -----
    stage.addEventListener("pointermove", function (e) {
      if (dragging) {
        var dx = e.clientX - lastX;
        accum += dx;
        lastX = e.clientX;
        var step = stage.clientWidth / (framesCount * 1.4); // sensitivity
        if (Math.abs(accum) >= step) {
          var dir = accum > 0 ? -1 : 1; // drag right -> spin toward viewer's left frame
          show(frame + dir);
          accum = 0;
          hideHintOnce();
        }
        return;
      }
      if (e.pointerType === "mouse") zoomMove(e);
    });

    stage.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse" && !dragging) showZoom();
    });
    stage.addEventListener("pointerleave", function () {
      dragging = false;
      stage.classList.remove("grabbing");
      hideZoom();
    });

    function showZoom() {
      lens.style.display = "block";
      result.style.display = "block";
    }
    function hideZoom() {
      lens.style.display = "none";
      result.style.display = "none";
    }
    function zoomMove(e) {
      var rect = stage.getBoundingClientRect();
      var activeImg = stage.querySelector("img.active");
      var src = activeImg.getAttribute("src");

      var lensW = lens.offsetWidth, lensH = lens.offsetHeight;
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;

      var lx = Math.max(lensW / 2, Math.min(x, rect.width - lensW / 2));
      var ly = Math.max(lensH / 2, Math.min(y, rect.height - lensH / 2));
      lens.style.left = (lx - lensW / 2) + "px";
      lens.style.top = (ly - lensH / 2) + "px";

      result.style.backgroundImage = "url(" + src + ")";
      result.style.backgroundSize = (rect.width * ZOOM) + "px " + (rect.height * ZOOM) + "px";
      var bx = (lx * ZOOM) - result.offsetWidth / 2;
      var by = (ly * ZOOM) - result.offsetHeight / 2;
      result.style.backgroundPosition = "-" + bx + "px -" + by + "px";
      hideHintOnce();
    }

    show(0);
  }

  /* ---------- cart drawer ---------- */
  function openCart() { renderCart(); $("#cartOverlay").hidden = false; document.body.style.overflow = "hidden"; }
  function closeCart() {
    $("#cartOverlay").hidden = true;
    if ($("#detailOverlay").hidden) document.body.style.overflow = "";
  }

  function cartCustomizationHTML(item) {
    var customization = normalizeCustomization(item.customization);
    var laces = optionFor("laces", customization.laces);
    var insole = optionFor("insole", customization.insole);
    var material = optionFor("material", customization.material);
    var charm = optionFor("charm", customization.charm);
    return '<div class="cart-customization">' +
      '<span class="cart-customization-dot" style="--choice-color:' + laces.color + '"></span>' +
      '<span>Laces: ' + laces.label + ' · Insole: ' + insole.label + '<br>' + material.label + ' · ' + charm.label + '</span>' +
      '</div>';
  }

  function renderCart() {
    var items = $("#cartItems");
    var foot = $("#cartFoot");
    if (!cart.length) {
      items.innerHTML =
        '<div class="cart-empty">' +
        '<svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
        "<p>Your cart is empty.</p>" +
        "</div>";
      foot.innerHTML = "";
      return;
    }

    items.innerHTML = cart.map(function (i) {
      return (
        '<div class="cart-item">' +
        '<div class="cart-item-img"><img src="' + i.img + '" alt="' + i.name + '" /></div>' +
        '<div class="cart-item-info">' +
        "<h4>" + i.name + "</h4>" +
        '<div class="meta">US ' + i.size + " · " + money(i.price) + "</div>" +
        cartCustomizationHTML(i) +
        '<div class="cart-item-bottom">' +
        '<div class="qty">' +
        '<button data-dec="' + i.key + '" aria-label="Decrease quantity">−</button>' +
        "<span>" + i.qty + "</span>" +
        '<button data-inc="' + i.key + '" aria-label="Increase quantity">+</button>' +
        "</div>" +
        '<span class="cart-item-price">' + money(i.price * i.qty) + "</span>" +
        "</div>" +
        '<button class="remove-link" data-customize="' + i.key + '">Edit customization</button>' +
        '<button class="remove-link" data-rm="' + i.key + '">Remove</button>' +
        "</div>" +
        "</div>"
      );
    }).join("");

    foot.innerHTML =
      '<div class="cart-total"><span class="lbl">Subtotal</span><span class="val">' + money(cartTotal()) + "</span></div>" +
      '<p class="cart-fine">Shipping &amp; taxes calculated at checkout · Free returns for 30 days</p>' +
      '<button class="btn btn-primary btn-block btn-lg" id="checkoutBtn">Checkout</button>';

    Array.prototype.forEach.call(items.querySelectorAll("[data-inc]"), function (b) {
      b.addEventListener("click", async function () {
        if (await ensureAuthenticated(true)) setQty(b.getAttribute("data-inc"), 1);
      });
    });
    Array.prototype.forEach.call(items.querySelectorAll("[data-dec]"), function (b) {
      b.addEventListener("click", function () { setQty(b.getAttribute("data-dec"), -1); });
    });
    Array.prototype.forEach.call(items.querySelectorAll("[data-rm]"), function (b) {
      b.addEventListener("click", function () { removeItem(b.getAttribute("data-rm")); });
    });
    Array.prototype.forEach.call(items.querySelectorAll("[data-customize]"), function (b) {
      b.addEventListener("click", function () {
        var item = cart.find(function (entry) { return entry.key === b.getAttribute("data-customize"); });
        if (item) openCustomizationStudio({
          mode: "cart",
          key: item.key,
          productId: item.id,
          size: item.size,
          customization: normalizeCustomization(item.customization)
        });
      });
    });
    $("#checkoutBtn").addEventListener("click", async function () {
      if (await ensureAuthenticated()) renderCheckout();
    });
  }

  /* ---------- checkout ---------- */
  function renderCheckout() {
    var foot = $("#cartFoot");
    var items = $("#cartItems");
    items.innerHTML =
      '<form class="checkout-form" id="checkoutForm">' +
      '<div class="field"><label for="ckEmail">Email</label><input id="ckEmail" type="email" required pattern="[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}" placeholder="you@email.com" title="Please enter a valid email address (e.g., name@example.com)" /></div>' +
      '<div class="field"><label for="ckName">Full name</label><input id="ckName" type="text" required minlength="2" maxlength="50" pattern="[A-Za-z\\s]{2,}" placeholder="Alex Morgan" title="Full name should be at least 2 letters" /></div>' +
      '<div class="field"><label for="ckAddr">Address</label><input id="ckAddr" type="text" required minlength="5" maxlength="100" placeholder="123 Market St" title="Address should be at least 5 characters" /></div>' +
      '<div class="row">' +
      '<div class="field"><label for="ckCity">City</label><input id="ckCity" type="text" required minlength="2" pattern="[A-Za-z\\s]{2,}" placeholder="Portland" title="City should contain letters only" /></div>' +
      '<div class="field"><label for="ckZip">ZIP</label><input id="ckZip" type="text" required pattern="[0-9]{5,6}" minlength="5" maxlength="6" inputmode="numeric" placeholder="97201" title="ZIP code must be 5 or 6 digits" /></div>' +
      "</div>" +
      '<div class="field"><label for="ckCard">Card number</label><input id="ckCard" type="text" required inputmode="numeric" pattern="[0-9\\s]{16,19}" minlength="16" maxlength="19" placeholder="4242 4242 4242 4242" title="Card number must be 16 digits" /></div>' +
      '<div class="row">' +
      '<div class="field"><label for="ckExp">Expiry</label><input id="ckExp" type="text" required pattern="(0[1-9]|1[0-2])\\/[0-9]{2}" maxlength="5" placeholder="MM/YY" title="Expiry format must be MM/YY (e.g., 08/28)" /></div>' +
      '<div class="field"><label for="ckCvc">CVC</label><input id="ckCvc" type="text" required inputmode="numeric" pattern="[0-9]{3,4}" minlength="3" maxlength="4" placeholder="123" title="CVC must be 3 or 4 digits" /></div>' +
      "</div>" +
      "</form>";
    foot.innerHTML =
      '<div class="cart-total"><span class="lbl">Total</span><span class="val">' + money(cartTotal()) + "</span></div>" +
      '<button class="btn btn-primary btn-block btn-lg" id="payBtn">Pay ' + money(cartTotal()) + "</button>" +
      '<button class="link-back" id="backToCart">Back to cart</button>';

    $("#backToCart").addEventListener("click", renderCart);
    $("#payBtn").addEventListener("click", async function (e) {
      e.preventDefault();
      var form = $("#checkoutForm");
      if (!form.reportValidity()) return;
      if (!(await ensureAuthenticated())) return;

      var options = {
        key: "rzp_test_dummykey123", // Fake test key
        amount: cartTotal() * 100, // Amount in paise
        currency: "USD",
        name: "SoleStyle",
        description: "Premium Footwear Checkout",
        image: "https://example.com/your_logo",
        handler: async function (response) {
          var orderData = {
            id: "ord_" + Math.random().toString(36).substr(2, 9),
            customer_name: $("#ckName").value,
            customer_email: $("#ckEmail").value,
            shipping_address: $("#ckAddr").value,
            city: $("#ckCity").value,
            zip: $("#ckZip").value,
            total_amount: cartTotal(),
            payment_id: response.razorpay_payment_id || ("fake_pay_" + Date.now()),
            items: cart.map(function (c) {
              return { id: c.id, size: c.size, qty: c.qty, price: c.price, customization: c.customization };
            })
          };

          try {
            var orderResponse = await fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(orderData)
            });
            if (!orderResponse.ok) {
              if (orderResponse.status === 401) {
                localStorage.removeItem('solestyle_user');
                window.location.href = 'auth.html';
              } else {
                toast('The order could not be saved. Please contact support before retrying.');
              }
              return;
            }
          } catch (error) {
            toast('The order could not be saved. Please contact support before retrying.');
            return;
          }

          cart = [];
          persist();
          syncCartBadge();
          showSuccess();
          toast("Payment successful: " + (response.razorpay_payment_id || "Demo Paid"));
        },
        prefill: {
          name: $("#ckName").value,
          email: $("#ckEmail").value,
        },
        theme: {
          color: "#c8894e"
        }
      };

      // If user has a real key, use official SDK, otherwise use the realistic Razorpay simulator
      if (window.RAZORPAY_KEY_ID && !window.RAZORPAY_KEY_ID.includes("dummy") && window.Razorpay) {
        var rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function () {
          toast("Payment failed. Try again.");
        });
        rzp.open();
      } else {
        openFakeRazorpay(options);
      }
    });
  }

  /* ---------- Razorpay Fake / Test Mode Modal Simulator ---------- */
  function openFakeRazorpay(options) {
    var overlay = $("#rzpOverlay");
    var amtStr = money(cartTotal());
    $("#rzpAmountDisplay").textContent = amtStr;
    $("#rzpPayBtnAmount").textContent = amtStr;

    // Reset view
    $("#rzpLoading").style.display = "none";
    $("#rzpPane-card").style.display = "block";
    $("#rzpPane-upi").style.display = "none";
    $("#rzpPane-netbanking").style.display = "none";
    $("#rzpConfirmPay").disabled = false;

    // Tabs
    var tabs = overlay.querySelectorAll(".rzp-tab");
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.classList.remove("active");
      if (tab.getAttribute("data-tab") === "card") tab.classList.add("active");
      tab.onclick = function () {
        Array.prototype.forEach.call(tabs, function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        var target = tab.getAttribute("data-tab");
        $("#rzpPane-card").style.display = target === "card" ? "block" : "none";
        $("#rzpPane-upi").style.display = target === "upi" ? "block" : "none";
        $("#rzpPane-netbanking").style.display = target === "netbanking" ? "block" : "none";
      };
    });

    // Bank pills
    var banks = overlay.querySelectorAll(".rzp-bank-pill");
    Array.prototype.forEach.call(banks, function (b) {
      b.onclick = function () {
        Array.prototype.forEach.call(banks, function (x) { x.classList.remove("active"); });
        b.classList.add("active");
      };
    });

    overlay.hidden = false;

    function closeRzp() {
      overlay.hidden = true;
    }

    $("#closeRzpBtn").onclick = closeRzp;
    $("#closeRzpBackdrop").onclick = closeRzp;

    $("#rzpConfirmPay").onclick = function () {
      $("#rzpConfirmPay").disabled = true;
      $("#rzpPane-card").style.display = "none";
      $("#rzpPane-upi").style.display = "none";
      $("#rzpPane-netbanking").style.display = "none";
      $("#rzpLoading").style.display = "block";
      $("#rzpLoadingText").textContent = "Processing payment with Razorpay...";

      setTimeout(function () {
        $("#rzpLoadingText").textContent = "Payment Authorized! Confirming...";
        setTimeout(function () {
          closeRzp();
          var fakePaymentId = "pay_test_" + Math.random().toString(36).substr(2, 9);
          if (options && typeof options.handler === "function") {
            options.handler({ razorpay_payment_id: fakePaymentId });
          }
        }, 500);
      }, 900);
    };
  }

  function showSuccess() {
    var items = $("#cartItems");
    var foot = $("#cartFoot");
    items.innerHTML =
      '<div class="checkout-success">' +
      '<div class="check"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 6 9 17l-5-5"/></svg></div>' +
      "<h3>Order confirmed</h3>" +
      "<p>Thanks for shopping with SoleStyle. A receipt is on its way to your inbox and your pair is being prepped for dispatch.</p>" +
      '<button class="link-back" id="keepShopping">Continue shopping</button>' +
      "</div>";
    foot.innerHTML = "";
    $("#keepShopping").addEventListener("click", closeCart);
  }

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  /* ---------- custom confirm modal ---------- */
  function showConfirmModal(message, confirmText, onConfirm) {
    var ov = document.createElement("div");
    ov.className = "overlay";
    ov.style.zIndex = "9999";
    ov.innerHTML = 
      '<div class="overlay-backdrop"></div>' +
      '<div class="detail-panel" style="width: calc(100% - 32px); max-width: 360px; padding: 32px 24px; text-align: center;">' +
      '<h3 style="margin-bottom: 24px; font-size: 1.25rem;">' + message + '</h3>' +
      '<div style="display: flex; gap: 12px; justify-content: center;">' +
      '<button class="btn btn-ghost" id="modalCancel" style="flex: 1;">Cancel</button>' +
      '<button class="btn btn-primary" id="modalConfirm" style="flex: 1; border-color: transparent;">' + confirmText + '</button>' +
      '</div>' +
      '</div>';
      
    document.body.appendChild(ov);
    
    var close = function() {
      if (document.body.contains(ov)) {
        document.body.removeChild(ov);
      }
    };
    
    ov.querySelector("#modalCancel").onclick = close;
    ov.querySelector(".overlay-backdrop").onclick = close;
    ov.querySelector("#modalConfirm").onclick = function() {
      close();
      onConfirm();
    };
  }

  /* ---------- global wiring ---------- */
  function init() {
    renderGrids();
    syncCartBadge();
    
    var authLink = $("#authLink");
    function setAuthLink(user) {
      if (!authLink) return;
      authLink.onclick = null;
      if (!user) {
        authLink.textContent = "Sign In";
        authLink.href = "auth.html";
        return;
      }
      authLink.textContent = "Welcome, " + user.firstName;
      authLink.href = "#";
      authLink.onclick = function (e) {
        e.preventDefault();
        showConfirmModal("Do you want to log out?", "Log Out", function () {
          fetch('/api/auth/logout', { method: 'POST' }).finally(function () {
            localStorage.removeItem("solestyle_user");
            window.location.reload();
          });
        });
      };
    }
    setAuthLink(null);
    fetch('/api/auth/session')
      .then(function (response) {
        if (!response.ok) throw new Error('No active session');
        return response.json();
      })
      .then(function (data) {
        localStorage.setItem('solestyle_user', JSON.stringify(data.user));
        setAuthLink(data.user);
      })
      .catch(function () {
        localStorage.removeItem('solestyle_user');
        setAuthLink(null);
      });

    $("#cartBtn").addEventListener("click", openCart);
    $("#launchCustomStudio").addEventListener("click", function () {
      if (!products.length) return;
      openCustomizationStudio({
        mode: "home",
        productId: products[0].id,
        size: null,
        customization: defaultCustomization()
      });
    });
    $("#customizerProduct").addEventListener("change", function () {
      if (!customizerContext || customizerContext.mode !== "home") return;
      customizerContext.productId = this.value;
      customizerContext.size = null;
      $("#customizerSizes").innerHTML = SIZES.map(function (size) {
        return '<button type="button" data-customizer-size="' + size + '" aria-pressed="false">' + size + '</button>';
      }).join("");
      updateCustomizationPreview();
    });
    $("#customizerSizes").addEventListener("click", function (event) {
      var button = event.target.closest("[data-customizer-size]");
      if (!button || !customizerContext) return;
      customizerContext.size = button.getAttribute("data-customizer-size");
      updateCustomizationPreview();
    });
    $("#customizerOptions").addEventListener("click", function (event) {
      var button = event.target.closest("[data-customizer-group]");
      if (!button || !customizerContext) return;
      customizerContext.customization[button.getAttribute("data-customizer-group")] = button.getAttribute("data-customizer-value");
      updateCustomizationPreview();
      saveStudioCustomization();
    });
    $("#customizerDone").addEventListener("click", completeCustomization);
    Array.prototype.forEach.call(document.querySelectorAll("[data-close-customizer]"), function (el) {
      el.addEventListener("click", closeCustomizationStudio);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-close-detail]"), function (el) {
      el.addEventListener("click", closeDetail);
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-close-cart]"), function (el) {
      el.addEventListener("click", closeCart);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var rzp = $("#rzpOverlay");
        if (rzp && !rzp.hidden) rzp.hidden = true;
        else if (!$("#customizerOverlay").hidden) closeCustomizationStudio();
        else if (!$("#detailOverlay").hidden) closeDetail();
        else if (!$("#cartOverlay").hidden) closeCart();
      }
    });

    // header scroll shadow
    var header = $("#siteHeader");
    var onScroll = function () { header.classList.toggle("scrolled", window.scrollY > 12); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // theme toggle
    var themeBtn = $("#themeToggleBtn");
    var isLight = localStorage.getItem("solestyle_theme") === "light";
    if (isLight) document.documentElement.classList.add("light-theme");

    themeBtn.addEventListener("click", function () {
      var html = document.documentElement;
      if (html.classList.contains("light-theme")) {
        html.classList.remove("light-theme");
        localStorage.setItem("solestyle_theme", "dark");
      } else {
        html.classList.add("light-theme");
        localStorage.setItem("solestyle_theme", "light");
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
