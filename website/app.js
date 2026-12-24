(() => {
  'use strict';

  const REPO = 'joaocansi/osaldo';
  const RELEASES_FALLBACK = `https://github.com/${REPO}/releases/latest`;

  /* ------------------------------------------------------------------------
     1. Mobile Navigation Menu
     ------------------------------------------------------------------------ */
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');

  if (mobileMenuBtn && mobileMenu) {
    const closeMobileMenu = () => {
      mobileMenu.classList.remove('open');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    };

    mobileMenuBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const isOpen = mobileMenu.classList.toggle('open');
      mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (event) => {
      if (!mobileMenu.classList.contains('open')) return;
      if (!mobileMenu.contains(event.target) && !mobileMenuBtn.contains(event.target)) {
        closeMobileMenu();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 820) closeMobileMenu();
    });
  }

  /* ------------------------------------------------------------------------
     2. Copy-to-Clipboard Buttons
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-copy-target');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return;

      const text = targetEl.textContent?.trim() || '';
      if (!text) return;

      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }

      const original = btn.textContent;
      btn.textContent = 'Copiado!';
      btn.classList.add('copied');
      window.setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('copied');
      }, 1800);
    });
  });

  /* ------------------------------------------------------------------------
     3. Download Page — Format Switcher, OS Highlight & Latest GitHub Release
     ------------------------------------------------------------------------ */
  const linuxDownloadBtn = document.getElementById('linuxDownloadBtn');
  const linuxInstallCmd = document.getElementById('linuxInstallCmd');
  const androidDownloadBtn = document.getElementById('androidDownloadBtn');
  const formatTabs = Array.from(document.querySelectorAll('[data-linux-format]'));

  if (linuxDownloadBtn && linuxInstallCmd && formatTabs.length > 0) {
    let activeFormat = 'deb';
    let version = '2.0.0';

    const formatMeta = {
      deb: {
        label: (size) => `Baixar .deb (Ubuntu / Debian · ${size || '~8,1 MB'})`,
        cmd: (v) => `sudo apt install ./Saldo_${v}_amd64.deb`,
        url: RELEASES_FALLBACK,
        size: null,
      },
      appimage: {
        label: (size) => `Baixar .AppImage (Universal · ${size || '~88 MB'})`,
        cmd: (v) => `chmod +x Saldo_${v}_amd64.AppImage && ./Saldo_${v}_amd64.AppImage`,
        url: RELEASES_FALLBACK,
        size: null,
      },
      rpm: {
        label: (size) => `Baixar .rpm (Fedora / openSUSE · ${size || '~8,1 MB'})`,
        cmd: (v) => `sudo dnf install ./Saldo-${v}-1.x86_64.rpm`,
        url: RELEASES_FALLBACK,
        size: null,
      },
      pacman: {
        label: (size) => `Baixar pacote pacman (Arch Linux · ${size || '~8,1 MB'})`,
        cmd: (v) => `sudo pacman -U Saldo-${v}-x86_64.tar.gz`,
        url: RELEASES_FALLBACK,
        size: null,
      },
    };

    const renderLinuxFormat = () => {
      const meta = formatMeta[activeFormat] || formatMeta.deb;
      linuxDownloadBtn.textContent = meta.label(meta.size);
      linuxDownloadBtn.setAttribute('href', meta.url);
      linuxInstallCmd.textContent = meta.cmd(version);

      formatTabs.forEach((tab) => {
        const isActive = tab.getAttribute('data-linux-format') === activeFormat;
        tab.classList.toggle('active', isActive);
        tab.setAttribute('aria-selected', String(isActive));
      });
    };

    formatTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        activeFormat = tab.getAttribute('data-linux-format') || 'deb';
        renderLinuxFormat();
      });
    });

    // Subtle highlight for visitor's current platform
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('android')) {
      document.getElementById('cardAndroid')?.classList.add('recommended');
    } else if (ua.includes('linux')) {
      document.getElementById('cardLinux')?.classList.add('recommended');
    }

    const formatBytes = (bytes) => {
      if (!Number.isFinite(bytes) || bytes <= 0) return null;
      const mb = bytes / (1024 * 1024);
      return `${mb.toFixed(1).replace('.', ',')} MB`;
    };

    renderLinuxFormat();

    // Non-blocking lookup of latest GitHub Release assets
    fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((release) => {
        if (!release || !release.tag_name) return;
        const cleanVersion = String(release.tag_name).replace(/^v/i, '');
        version = cleanVersion;

        document.querySelectorAll('[data-release-version]').forEach((el) => {
          el.textContent = cleanVersion;
        });
        document.querySelectorAll('[data-release-tag]').forEach((el) => {
          el.textContent = `v${cleanVersion}`;
        });

        const assets = Array.isArray(release.assets) ? release.assets : [];
        const findAsset = (re) => assets.find((a) => re.test(String(a.name || '')));

        const deb = findAsset(/\.deb$/i);
        const appimage = findAsset(/\.AppImage$/i);
        const rpm = findAsset(/\.rpm$/i);
        const pacman = findAsset(/(\.pkg\.tar\.zst|x86_64\.tar\.gz)$/i);
        const apk = findAsset(/\.apk$/i);

        if (deb) {
          formatMeta.deb.url = deb.browser_download_url;
          formatMeta.deb.size = formatBytes(deb.size);
          formatMeta.deb.cmd = () => `sudo apt install ./${deb.name}`;
        }
        if (appimage) {
          formatMeta.appimage.url = appimage.browser_download_url;
          formatMeta.appimage.size = formatBytes(appimage.size);
          formatMeta.appimage.cmd = () => `chmod +x ${appimage.name} && ./${appimage.name}`;
        }
        if (rpm) {
          formatMeta.rpm.url = rpm.browser_download_url;
          formatMeta.rpm.size = formatBytes(rpm.size);
          formatMeta.rpm.cmd = () => `sudo dnf install ./${rpm.name}`;
        }
        if (pacman) {
          formatMeta.pacman.url = pacman.browser_download_url;
          formatMeta.pacman.size = formatBytes(pacman.size);
          formatMeta.pacman.cmd = () => `sudo pacman -U ${pacman.name}`;
        }
        if (apk && androidDownloadBtn) {
          const apkSize = formatBytes(apk.size) || '~20 MB';
          androidDownloadBtn.setAttribute('href', apk.browser_download_url);
          androidDownloadBtn.textContent = `Baixar APK (arm64 · ${apkSize})`;
        }

        renderLinuxFormat();
      })
      .catch(() => {
        // Keep clean GitHub Releases fallback silently
      });
  }

  /* ------------------------------------------------------------------------
     4. Documentation Page — Sidebar Navigation, Hash Routing & Prev/Next
     ------------------------------------------------------------------------ */
  const docLinks = Array.from(document.querySelectorAll('[data-doc-link]'));
  const docSections = Array.from(document.querySelectorAll('.doc-section'));
  const docPrevLink = document.getElementById('docPrevLink');
  const docNextLink = document.getElementById('docNextLink');
  const docsSidebar = document.getElementById('docsSidebar');
  const docsSidebarBtn = document.getElementById('docsSidebarBtn');
  const docsMobileCurrent = document.getElementById('docsMobileCurrent');

  if (docLinks.length > 0 && docSections.length > 0) {
    const orderedIds = docSections.map((section) => section.id);

    const activateDoc = (id, { updateHash = false, scrollTop = false } = {}) => {
      const targetId = orderedIds.includes(id) ? id : orderedIds[0];
      const idx = orderedIds.indexOf(targetId);

      docSections.forEach((section) => {
        section.classList.toggle('active', section.id === targetId);
      });

      docLinks.forEach((link) => {
        const active = link.getAttribute('data-doc-link') === targetId;
        link.classList.toggle('active', active);
        if (active) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      });

      const currentSection = docSections[idx];
      if (docsMobileCurrent && currentSection) {
        docsMobileCurrent.textContent = currentSection.getAttribute('data-doc-title') || '';
      }

      if (docPrevLink) {
        if (idx > 0) {
          const prevSec = docSections[idx - 1];
          docPrevLink.href = `#${prevSec.id}`;
          docPrevLink.textContent = `← Anterior: ${prevSec.getAttribute('data-doc-title') || ''}`;
          docPrevLink.classList.remove('hidden');
        } else {
          docPrevLink.classList.add('hidden');
        }
      }

      if (docNextLink) {
        if (idx < docSections.length - 1) {
          const nextSec = docSections[idx + 1];
          docNextLink.href = `#${nextSec.id}`;
          docNextLink.textContent = `Próximo: ${nextSec.getAttribute('data-doc-title') || ''} →`;
          docNextLink.classList.remove('hidden');
        } else {
          docNextLink.classList.add('hidden');
        }
      }

      if (updateHash && window.location.hash !== `#${targetId}`) {
        history.pushState(null, '', `#${targetId}`);
      }

      if (docsSidebar && docsSidebarBtn && docsSidebar.classList.contains('open')) {
        docsSidebar.classList.remove('open');
        docsSidebarBtn.setAttribute('aria-expanded', 'false');
      }

      if (scrollTop) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    const bindDocAnchor = (anchor) => {
      anchor.addEventListener('click', (event) => {
        const href = anchor.getAttribute('href') || '';
        if (!href.startsWith('#')) return;
        event.preventDefault();
        activateDoc(href.slice(1), { updateHash: true, scrollTop: true });
      });
    };

    docLinks.forEach(bindDocAnchor);
    if (docPrevLink) bindDocAnchor(docPrevLink);
    if (docNextLink) bindDocAnchor(docNextLink);

    if (docsSidebarBtn && docsSidebar) {
      docsSidebarBtn.addEventListener('click', () => {
        const isOpen = docsSidebar.classList.toggle('open');
        docsSidebarBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }

    window.addEventListener('hashchange', () => {
      const hashId = window.location.hash.replace(/^#/, '');
      activateDoc(hashId, { updateHash: false, scrollTop: false });
    });

    const initialHash = window.location.hash.replace(/^#/, '');
    activateDoc(initialHash || orderedIds[0], { updateHash: false, scrollTop: false });
    if (initialHash) {
      window.requestAnimationFrame(() => window.scrollTo(0, 0));
    }
  }
})();
