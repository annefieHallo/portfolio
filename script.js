tailwind.config = {
      darkMode: "class",
      theme: {
        extend: {
          colors: {
            "forest-deep": "#064E3B",
            "forest-accent": "#0E7A4A",
            "forest-light": "#10B981",
            "ink-black": "#111111",
            "gallery-ground": "#FFFFFF",
            "gallery-subtle": "#F5F6F4",
            "gallery-off": "#FBFBFA",
            "sage-tint": "#E8F5EE",
            "line-hairline": "#D9DADC",
            "line-subtle": "#E5E6E4",
            "type-muted": "#5F5E5E",
            "type-body": "#333333"
          },
          fontFamily: {
            mono: ["'Space Mono'", "monospace"],
            typewriter: ["'Courier Prime'", "monospace"]
          }
        }
      }
    };

// 1. Live Scroll Progress, Coordinates & Persistent Side Rail Line
  const sideRail = document.getElementById('side-rail-wave');
  const depthText = document.getElementById('depth-indicator');
  const headerAxis = document.getElementById('header-scroll-pct');
  let sideRailLength = 0;

  if (sideRail) {
    sideRailLength = sideRail.getTotalLength ? sideRail.getTotalLength() : 800;
    sideRail.style.strokeDasharray = sideRailLength;
    sideRail.style.strokeDashoffset = sideRailLength;
  }

  function updateScrollState() {
    const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolledFraction = height > 0 ? winScroll / height : 0;
    const scrolledPercent = Math.min(100, Math.max(0, Math.round(scrolledFraction * 100)));

    // Header bar
    const progressBar = document.getElementById('scroll-progress-bar');
    if (progressBar) {
      progressBar.style.width = scrolledPercent + '%';
    }

    // Depth meters
    if (depthText) depthText.innerText = (scrolledPercent < 10 ? '0' : '') + scrolledPercent + '%';
    if (headerAxis) headerAxis.innerText = 'AXIS: ' + (scrolledPercent < 10 ? '00' : (scrolledPercent < 100 ? '0' : '')) + scrolledPercent + '%';

    // Side rail drawing
    if (sideRail && sideRailLength > 0) {
      const drawOffset = sideRailLength - (scrolledFraction * sideRailLength);
      sideRail.style.strokeDashoffset = Math.max(0, drawOffset);
    }

    // Parallax effects on showcase images
    const parallaxImages = document.querySelectorAll('.parallax-img');
    const viewportHeight = window.innerHeight;
    parallaxImages.forEach(img => {
      const rect = img.getBoundingClientRect();
      if (rect.top < viewportHeight && rect.bottom > 0) {
        const offset = (rect.top + rect.height / 2) - (viewportHeight / 2);
        const translateY = offset * 0.08;
        img.style.transform = `translateY(${translateY}px)`;
      }
    });
  }

  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState);
  updateScrollState();

  // 2. IntersectionObserver for Scroll Reveal & Squiggly Lines Draw-in
  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -60px 0px',
    threshold: 0.15
  };

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        
        const squiggles = entry.target.classList.contains('squiggle-path') 
          ? [entry.target] 
          : entry.target.querySelectorAll('.squiggle-path');
        squiggles.forEach(sq => sq.classList.add('drawn'));

        const counters = entry.target.querySelectorAll('.count-up');
        counters.forEach(counter => {
          if (!counter.dataset.counted) {
            counter.dataset.counted = "true";
            const target = parseInt(counter.dataset.target, 10);
            let current = 0;
            const step = Math.max(1, Math.floor(target / 12));
            const timer = setInterval(() => {
              current += step;
              if (current >= target) {
                current = target;
                clearInterval(timer);
              }
              counter.innerText = (current < 10 ? '0' : '') + current;
            }, 60);
          }
        });

        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  document.querySelectorAll('.scroll-reveal').forEach(el => revealObserver.observe(el));

  const squiggleObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('drawn');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.squiggle-path').forEach(el => squiggleObserver.observe(el));

  // 3. Custom Typewriter / Crosshair Cursor (with Vibrant Green Highlight)
  const cursorDot = document.getElementById('cursor-center');
  const cursorRing = document.getElementById('cursor-ring');

  if (cursorDot && cursorRing && window.innerWidth > 768) {
    document.addEventListener('mousemove', (e) => {
      cursorDot.style.left = e.clientX + 'px';
      cursorDot.style.top = e.clientY + 'px';
      cursorRing.style.left = e.clientX + 'px';
      cursorRing.style.top = e.clientY + 'px';
    });

    const hoverTargets = document.querySelectorAll('button, a, img, input, .cursor-pointer, .tag-filter-btn');
    hoverTargets.forEach((target) => {
      target.addEventListener('mouseenter', () => {
        cursorRing.style.width = '46px';
        cursorRing.style.height = '46px';
        cursorRing.style.borderColor = '#0E7A4A';
        cursorRing.style.backgroundColor = 'rgba(14, 122, 74, 0.12)';
      });
      target.addEventListener('mouseleave', () => {
        cursorRing.style.width = '32px';
        cursorRing.style.height = '32px';
        cursorRing.style.borderColor = 'rgba(14, 122, 74, 0.4)';
        cursorRing.style.backgroundColor = 'transparent';
      });
    });
  }

  // Page-wide dot field with a single pastel hover accent
  const dotCanvas = document.createElement('canvas');
  dotCanvas.id = 'page-dots';
  dotCanvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(dotCanvas);

  const dotContext = dotCanvas.getContext('2d');
  const dotSpacing = 18;
  const dotInfluenceRadius = 40;
  const dotColors = ['#7bf2ca', '#82d2e2', '#91a4e1', '#cd8ff6'];
  const dotHoverProgress = new Map();
  let pointerPosition = null;
  let canvasScale = 1;
  let dotAnimationFrame = null;

  function scheduleDotRender() {
    if (dotAnimationFrame === null) {
      dotAnimationFrame = requestAnimationFrame(() => {
        dotAnimationFrame = null;
        drawPageDots();
      });
    }
  }

  function resizeDotCanvas() {
    canvasScale = Math.min(window.devicePixelRatio || 1, 2);
    dotCanvas.width = Math.round(window.innerWidth * canvasScale);
    dotCanvas.height = Math.round(window.innerHeight * canvasScale);
    dotContext.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
    scheduleDotRender();
  }

  function drawPageDots() {
    const columns = Math.ceil(window.innerWidth / dotSpacing);
    const rows = Math.ceil(window.innerHeight / dotSpacing);
    for (const dot of dotHoverProgress.values()) dot.target = 0;

    if (pointerPosition) {
      const firstColumn = Math.max(0, Math.floor((pointerPosition.x - dotInfluenceRadius - dotSpacing / 2) / dotSpacing));
      const lastColumn = Math.min(columns, Math.ceil((pointerPosition.x + dotInfluenceRadius - dotSpacing / 2) / dotSpacing));
      const firstRow = Math.max(0, Math.floor((pointerPosition.y - dotInfluenceRadius - dotSpacing / 2) / dotSpacing));
      const lastRow = Math.min(rows, Math.ceil((pointerPosition.y + dotInfluenceRadius - dotSpacing / 2) / dotSpacing));

      for (let row = firstRow; row <= lastRow; row++) {
        for (let column = firstColumn; column <= lastColumn; column++) {
          const x = column * dotSpacing + dotSpacing / 2;
          const y = row * dotSpacing + dotSpacing / 2;
          const distance = Math.hypot(pointerPosition.x - x, pointerPosition.y - y);
          const key = `${row}:${column}`;
          if (distance <= dotInfluenceRadius) {
            const dot = dotHoverProgress.get(key) || {
              x,
              y,
              row,
              column,
              progress: 0,
              color: dotColors[(column + row) % dotColors.length]
            };
            dot.target = 1 - distance / dotInfluenceRadius;
            dotHoverProgress.set(key, dot);
          }
        }
      }
    }

    let isAnimating = false;
    for (const [key, dot] of dotHoverProgress) {
      const target = dot.target || 0;
      dot.progress += (target - dot.progress) * 0.2;
      if (Math.abs(target - dot.progress) < 0.01) dot.progress = target;
      if (target === 0 && dot.progress === 0) {
        dotHoverProgress.delete(key);
      } else if (dot.progress !== target) {
        isAnimating = true;
      }
    }

    dotContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column <= columns; column++) {
        const x = column * dotSpacing + dotSpacing / 2;
        const y = row * dotSpacing + dotSpacing / 2;
        dotContext.beginPath();
        dotContext.arc(x, y, 1.2, 0, Math.PI * 2);
        dotContext.fillStyle = 'rgba(95, 94, 94, 0.2)';
        dotContext.fill();
      }
    }

    for (const dot of dotHoverProgress.values()) {
      dotContext.beginPath();
      dotContext.arc(dot.x, dot.y, 1.5 + 3.5 * dot.progress, 0, Math.PI * 2);
      dotContext.globalAlpha = dot.progress;
      dotContext.fillStyle = dot.color;
      dotContext.fill();
    }
    dotContext.globalAlpha = 1;

    if (isAnimating) scheduleDotRender();
  }

  window.addEventListener('resize', resizeDotCanvas);
  document.addEventListener('pointermove', (event) => {
    pointerPosition = { x: event.clientX, y: event.clientY };
    scheduleDotRender();
  }, { passive: true });
  window.addEventListener('blur', () => {
    pointerPosition = null;
    scheduleDotRender();
  });
  resizeDotCanvas();

  const vennDiagram = document.querySelector('#manifesto .venn-diagram');
  if (vennDiagram) {
    const vennLayout = vennDiagram.closest('.venn-layout');
    const setActiveCircle = (activeCircle) => {
      vennDiagram.dataset.activeCircle = activeCircle;
      if (vennLayout) vennLayout.dataset.activeCircle = activeCircle;
    };
    const clearActiveCircle = () => {
      delete vennDiagram.dataset.activeCircle;
      if (vennLayout) delete vennLayout.dataset.activeCircle;
    };
    const handleShapeLeave = (event) => {
      const nextTarget = event.relatedTarget;
      if (nextTarget && nextTarget.closest?.('.venn-circle, .venn-intersection')) return;
      if (intersection && intersection.matches(':focus')) return;
      clearActiveCircle();
    };

    vennDiagram.querySelectorAll('.venn-circle').forEach((circle) => {
      circle.addEventListener('pointerenter', () => {
        const activeCircle = circle.classList.contains('venn-circle-vr') ? 'vr' : 'human';
        setActiveCircle(activeCircle);
      });
      circle.addEventListener('pointerleave', handleShapeLeave);
    });
    const intersection = vennDiagram.querySelector('.venn-intersection');
    if (intersection) {
      intersection.addEventListener('pointerenter', () => setActiveCircle('intersection'));
      intersection.addEventListener('pointerleave', handleShapeLeave);
      intersection.addEventListener('focus', () => setActiveCircle('intersection'));
      intersection.addEventListener('blur', () => {
        if (!vennDiagram.matches(':hover')) clearActiveCircle();
      });
    }
    vennDiagram.addEventListener('pointerleave', () => {
      if (!intersection || !intersection.matches(':focus')) clearActiveCircle();
    });
  }

  // 4. Modal Control Functions
  function openModal(id) {
    const modal = document.getElementById('modal-' + id);
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal(id) {
    const modal = document.getElementById('modal-' + id);
    if (modal) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      document.body.style.overflow = '';
    }
  }

  function handleBackdropClick(event, id) {
    if (event.target.id === 'modal-' + id) {
      closeModal(id);
    }
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      ['aura', 'sonic', 'avenir', 'project4', 'project5', 'project6', 'project7', 'project8', 'project9'].forEach(id => closeModal(id));
    }
  });

  // Copy PGP Key feedback
  function copyPgpKey(btn) {
    const originalText = btn.innerText;
    navigator.clipboard.writeText("-----BEGIN PGP PUBLIC KEY BLOCK-----\nVersion: ElenaVance-Atelier-Key-2024\nmQENBF2k...94F82B31C771\n-----END PGP PUBLIC KEY BLOCK-----");
    btn.innerText = "[COPIED TO CLIPBOARD ✓]";
    btn.classList.add('bg-[#0E7A4A]', 'text-white');
    setTimeout(() => {
      btn.innerText = originalText;
      btn.classList.remove('bg-[#0E7A4A]', 'text-white');
    }, 2400);
  }

  // 5. Real-time Zurich / Tokyo live clock
  function updateClocks() {
    const now = new Date();
    
    const zurichTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Zurich',
      hour: '2-digit',
      minute: '2-digit'
    }).format(now);

    const tokyoTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Tokyo',
      hour: '2-digit',
      minute: '2-digit'
    }).format(now);

    const ticker = document.getElementById('live-dual-ticker');
    if (ticker) {
      ticker.innerText = `■ AMSTERDAM ${zurichTime}`;
    }

    const footerTime = document.getElementById('footer-time');
    if (footerTime) {
      footerTime.innerText = `SYSTEM CLOCK: UTC+1 (${zurichTime})`;
    }
  }
  updateClocks();
  setInterval(updateClocks, 10000);

  // 6. Interactive Tag Cloud Filtering
  function filterProjects(filterCategory, clickedBtn) {
    const allButtons = document.querySelectorAll('.tag-filter-btn');
    const projectCards = document.querySelectorAll('.project-card-item');
    const counterSpan = document.getElementById('studies-counter');

    // Update active button state
    allButtons.forEach(btn => {
      if (btn.dataset.filter === filterCategory) {
        btn.classList.add('bg-[#0E7A4A]', 'text-white', 'border-[#0E7A4A]', 'font-bold', 'shadow-sm');
        btn.classList.remove('bg-white', 'text-[#111111]', 'border-neutral-300');
      } else {
        btn.classList.remove('bg-[#0E7A4A]', 'text-white', 'border-[#0E7A4A]', 'font-bold', 'shadow-sm');
        btn.classList.add('bg-white', 'text-[#111111]', 'border-neutral-300');
      }
    });

    let visibleCount = 0;
    projectCards.forEach(card => {
      const categories = (card.dataset.categories || '').split(' ');
      if (filterCategory === 'all' || categories.includes(filterCategory)) {
        card.classList.remove('hidden-by-filter');
        card.style.opacity = '0';
        card.style.transform = 'translateY(12px)';
        setTimeout(() => {
          card.style.opacity = '1';
          card.style.transform = 'translateY(0)';
        }, 40);
        visibleCount++;
      } else {
        card.classList.add('hidden-by-filter');
      }
    });

    if (counterSpan) {
      counterSpan.innerText = `SHOWING [${visibleCount}/6] STUDIES`;
    }
  }