(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);

  const pad = (number) => String(number).padStart(2, "0");

  const onPageReady = (callback) => {
    if (!document.body.classList.contains("is-loading")) {
      callback();
      return;
    }
    const watcher = new MutationObserver(() => {
      if (document.body.classList.contains("is-loading")) return;
      watcher.disconnect();
      callback();
    });
    watcher.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  };

  const initPreloader = () => {
    const preloader = $("#preloader");
    const counter = $("#preloader-counter");

    if (!preloader || !counter) {
      document.body.classList.remove("is-loading");
      return;
    }

    const duration = 900;
    const startedAt = performance.now();

    const tick = () => {
      const progress = Math.min(1, (performance.now() - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 2);
      counter.textContent = String(Math.floor(eased * 100)).padStart(3, "0");

      if (progress < 1) {
        requestAnimationFrame(tick);
        return;
      }

      counter.textContent = "100";
      setTimeout(() => {
        preloader.classList.add("is-out");
        document.body.classList.remove("is-loading");
        setTimeout(() => preloader.remove(), 1500);
      }, 350);
    };

    requestAnimationFrame(tick);
  };

  const renderProjects = (projects) => {
    const container = $("#projects");
    if (!container) return;

    const listItems = projects
      .map(
        (project, index) => `
          <li class="showcase__row">
            <button class="showcase__item${index === 0 ? " is-active" : ""}" type="button" aria-pressed="${index === 0}" aria-controls="project-preview">
              <span class="showcase__num">${pad(index + 1)}</span>
              <span class="showcase__text">
                <span class="showcase__title">${escapeHtml(project.title)}${project.link ? ' <span class="showcase__ext-inline" aria-hidden="true">&nearr;</span>' : ""}</span>
                <span class="showcase__description">${escapeHtml(project.description)}</span>
                <span class="showcase__technologies">${escapeHtml(project.technologies)}</span>
              </span>
              <span class="showcase__year">${escapeHtml(project.year)}</span>
            </button>
            ${project.link ? `<a class="showcase__ext" href="${escapeHtml(project.link)}" target="_blank" rel="noopener" aria-label="Ver o repositório de ${escapeHtml(project.title)} no GitHub">&nearr;</a>` : ""}
          </li>`
      )
      .join("");

    const frames = projects
      .map((project, index) => {
        const image = `<img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.title)}" loading="lazy"${project.imageStyle ? ` style="${project.imageStyle}"` : ""} />`;
        const content = project.link
          ? `<a href="${escapeHtml(project.link)}" target="_blank" rel="noopener" class="showcase__open" aria-label="Abrir ${escapeHtml(project.title)} no GitHub">
              ${image}
              <span class="showcase__badge">Ver no GitHub &nearr;</span>
            </a>`
          : image;
        return `
          <figure class="showcase__frame${index === 0 ? " is-active" : ""}"${index === 0 ? "" : " inert"}${project.frameStyle ? ` style="${project.frameStyle}"` : ""}>
            ${content}
          </figure>`;
      })
      .join("");

    container.innerHTML = `
      <ol class="showcase__list" aria-label="Projetos">${listItems}</ol>
      <div class="showcase__stage" id="project-preview">${frames}</div>`;

    const buttons = $$(".showcase__item", container);
    const frameElements = $$(".showcase__frame", container);
    const stage = $(".showcase__stage", container);
    const mobile = matchMedia("(max-width: 899px)");
    let lastMobileProject = -1;

    mobile.addEventListener("change", () => {
      lastMobileProject = -1;
    });

    const select = (activeIndex) => {
      buttons.forEach((button, index) => {
        const active = index === activeIndex;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
        frameElements[index].classList.toggle("is-active", active);
        frameElements[index].inert = !active;
      });
    };

    buttons.forEach((button, index) => {
      button.parentElement.addEventListener("pointerenter", (event) => {
        if (!mobile.matches && event.pointerType === "mouse") select(index);
      });
      button.addEventListener("click", (event) => {
        const { link } = projects[index];
        const openRepository = link && (!mobile.matches || lastMobileProject === index);
        select(index);

        if (openRepository) {
          window.open(link, "_blank", "noopener");
          return;
        }

        if (!mobile.matches) return;
        lastMobileProject = index;

        if (event.detail > 0 && stage.getBoundingClientRect().top < 0) {
          stage.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "center" });
        }
      });
    });
  };

  const renderSkills = (skills) => {
    const container = $("#skills-list");
    if (!container) return;

    container.innerHTML = skills
      .map(
        (skill, index) => `
          <div class="service">
            <div class="service__head">
              <span class="service__num">${pad(index + 1)}</span>
              <h3 class="service__title">${escapeHtml(skill.title)}</h3>
            </div>
            <p class="service__desc">${escapeHtml(skill.description)}</p>
          </div>`
      )
      .join("");
  };

  const renderEntries = (container, entries, labels) => {
    if (!container) return;

    const list = (items, className) =>
      items ? `<ul class="${className}">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : "";

    container.innerHTML = entries
      .map((entry, index) => {
        const meta = [entry.place, entry.period].filter(Boolean).map(escapeHtml).join(" &middot; ");
        const status = entry.status ? ` <span class="status status--${entry.status}">${labels[entry.status]}</span>` : "";

        return `
          <div class="service">
            <div class="service__head">
              <span class="service__num">${pad(index + 1)}</span>
              <h3 class="service__title">${escapeHtml(entry.title)}</h3>
            </div>
            <div class="service__desc entry__body">
              <p class="entry__meta">${meta}${status}</p>
              ${entry.summary ? `<p>${escapeHtml(entry.summary)}</p>` : ""}
              ${list(entry.tasks, "entry__tasks")}
              ${list(entry.tags, "entry__tags")}
            </div>
          </div>`;
      })
      .join("");
  };

  const renderCertificates = (certificates) => {
    const container = $("#certificates-list");
    if (!container) return;

    container.innerHTML = certificates
      .map((certificate, index) => {
        const meta = [certificate.platform, certificate.year].filter(Boolean).map(escapeHtml).join(" &middot; ");
        let credential = "";

        if (certificate.link) {
          credential = `<p><a class="entry__link" href="${escapeHtml(certificate.link)}" target="_blank" rel="noopener">Ver credencial &nearr;</a></p>`;
        } else if (certificate.linkPending) {
          credential = `<p><span class="entry__link">Ver credencial &nearr;</span></p>`;
        }

        return `
          <div class="service">
            <div class="service__head">
              <span class="service__num">${pad(index + 1)}</span>
              <h3 class="service__title">${escapeHtml(certificate.title)}</h3>
            </div>
            <div class="service__desc entry__body">
              <p class="entry__meta">${meta}</p>
              ${credential}
            </div>
          </div>`;
      })
      .join("");
  };

  const initNav = () => {
    const nav = $("#nav");
    const menuToggle = $("#menu-toggle");
    if (!nav) return;

    let lastScrollY = window.scrollY;

    const onScroll = () => {
      if (nav.classList.contains("is-open")) return;
      const scrollY = window.scrollY;
      nav.classList.toggle("is-scrolled", scrollY > 100);
      nav.classList.toggle("is-hidden", scrollY > lastScrollY && scrollY > 100);
      lastScrollY = scrollY;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (!menuToggle) return;

    const setMenu = (open) => {
      nav.classList.toggle("is-open", open);
      if (open) nav.classList.remove("is-hidden");
      menuToggle.textContent = open ? "Fechar" : "Menu";
      menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      document.body.style.overflow = open ? "hidden" : "";
    };

    menuToggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
    $$(".nav__links a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  };

  const revealOnScroll = (selector) => {
    const elements = $$(selector);

    if (!("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-in"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -50px 0px" }
    );

    elements.forEach((element) => observer.observe(element));
  };

  const initMarquee = (track, direction) => {
    if (!track) return;

    let offset = 0;
    const speed = 0.5 * direction;

    const tick = () => {
      offset += speed;
      const width = track.scrollWidth / 2;
      if (offset <= -width) offset += width;
      if (offset >= 0 && direction > 0) offset -= width;
      track.style.transform = `translate3d(${offset}px, 0, 0)`;
      requestAnimationFrame(tick);
    };

    tick();
  };

  const initAnchorLinks = () => {
    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (event) => {
        const href = link.getAttribute("href");
        if (!href || href === "#") return;
        const target = $(href);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  };

  const initHeroRotator = (words) => {
    const rotator = $("#hero-rotator");
    if (!rotator || reducedMotion) return;

    const start = () => {
      rotator.innerHTML = words
        .map((word, index) => `<span class="rot-word${index === 0 ? " is-active" : ""}"${index ? ' aria-hidden="true"' : ""}>${escapeHtml(word)}</span>`)
        .join("");

      const items = $$(".rot-word", rotator);
      let current = 0;

      setInterval(() => {
        const previous = items[current];
        current = (current + 1) % items.length;
        const next = items[current];

        previous.classList.remove("is-active");
        previous.classList.add("is-out");
        next.classList.remove("is-out");
        next.classList.add("is-active");
        setTimeout(() => previous.classList.remove("is-out"), 800);
      }, 2600);
    };

    onPageReady(() => setTimeout(start, 2400));
  };

  const initBackToTop = () => {
    const button = $("#to-top");
    const hero = $(".hero");
    if (!button || !hero) return;

    new IntersectionObserver(([entry]) => button.classList.toggle("is-visible", !entry.isIntersecting), { threshold: 0.15 }).observe(hero);

    button.addEventListener("click", (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  };

  const initScrollHints = () => {
    const sections = $$("main > section");

    sections.forEach((section, index) => {
      const next = sections[index + 1];
      if (!next || section.classList.contains("hero") || section.classList.contains("marquee")) return;

      const hint = document.createElement("a");
      hint.className = "scroll-hint";
      hint.href = "#";
      hint.setAttribute("aria-label", "Rolar para a próxima seção");
      hint.innerHTML = '<span>Role</span><span class="scroll-hint__line" aria-hidden="true"></span>';
      hint.addEventListener("click", (event) => {
        event.preventDefault();
        next.scrollIntoView({ behavior: "smooth" });
      });

      section.appendChild(hint);
    });
  };

  const initFooterYear = () => {
    const year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
  };

  initPreloader();

  renderProjects(PORTFOLIO.projects);
  renderSkills(PORTFOLIO.skills);
  renderEntries($("#experience-list"), PORTFOLIO.experience, { current: "Atual", done: "Encerrado" });
  renderEntries($("#education-list"), PORTFOLIO.education, { current: "Em andamento", done: "Concluído" });
  renderCertificates(PORTFOLIO.certificates);

  initFooterYear();
  initNav();
  revealOnScroll(".reveal");
  revealOnScroll(".reveal-line");
  revealOnScroll(".service");
  initMarquee($("#marquee-1"), -1);
  initMarquee($("#marquee-2"), 1);
  initAnchorLinks();
  initHeroRotator(PORTFOLIO.heroWords);
  initBackToTop();
  initScrollHints();
})();
