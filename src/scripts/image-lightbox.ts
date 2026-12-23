const ZOOMABLE_SELECTOR = 'img';
const CLOSE_FALLBACK_MS = 240;

function isSvgSource(src: string): boolean {
  return /\.svg(\?|#|$)/i.test(src) || src.startsWith('data:image/svg+xml');
}

function getViewportBounds(hasCaption: boolean): { maxW: number; maxH: number } {
  const isCompact = window.innerWidth < 640;
  const horizontalPadding = isCompact ? 32 : 96;
  const verticalPadding = hasCaption ? (isCompact ? 128 : 148) : isCompact ? 80 : 96;

  return {
    maxW: Math.max(200, window.innerWidth - horizontalPadding),
    maxH: Math.max(200, window.innerHeight - verticalPadding),
  };
}

function applyDisplaySize(
  modalImg: HTMLImageElement,
  sourceImg: HTMLImageElement,
  src: string,
  hasCaption: boolean,
): void {
  const nw = sourceImg.naturalWidth || modalImg.naturalWidth;
  const nh = sourceImg.naturalHeight || modalImg.naturalHeight;

  if (!nw || !nh) {
    modalImg.style.width = '';
    modalImg.style.height = '';
    return;
  }

  const { maxW, maxH } = getViewportBounds(hasCaption);
  const fitScale = Math.min(maxW / nw, maxH / nh);

  let scale: number;
  if (isSvgSource(src)) {
    scale = fitScale;
  } else if (fitScale <= 1) {
    scale = fitScale;
  } else {
    const rect = sourceImg.getBoundingClientRect();
    const isNearNaturalSize = rect.width > 0 && nw <= rect.width * 1.2;
    scale = isNearNaturalSize ? Math.min(fitScale, 1.5) : 1;
  }

  modalImg.style.width = `${Math.round(nw * scale)}px`;
  modalImg.style.height = `${Math.round(nh * scale)}px`;
}

let activeLightboxCleanup: (() => void) | null = null;

export function cleanupImageLightbox(): void {
  activeLightboxCleanup?.();
  activeLightboxCleanup = null;
}

export function initImageLightbox(
  dialogId = 'image-lightbox',
  containerSelector = '[data-lightbox-scope], .prose-content',
): void {
  const dialog = document.getElementById(dialogId) as HTMLDialogElement | null;
  if (!dialog || dialog.dataset.initialized === 'true') return;

  cleanupImageLightbox();

  const modalImg = dialog.querySelector<HTMLImageElement>('[data-lightbox-image]');
  const captionEl = dialog.querySelector<HTMLElement>('[data-lightbox-caption]');
  const closeBtn = dialog.querySelector<HTMLButtonElement>('[data-lightbox-close]');
  const containers = Array.from(document.querySelectorAll<HTMLElement>(containerSelector));

  if (!modalImg || !captionEl || !closeBtn || containers.length === 0) return;

  const imageSet = new Set<HTMLImageElement>();
  for (const container of containers) {
    for (const img of container.querySelectorAll<HTMLImageElement>(ZOOMABLE_SELECTOR)) {
      if (!img.closest('a') && !img.closest('[data-no-zoom]')) {
        imageSet.add(img);
      }
    }
  }

  const images = Array.from(imageSet);

  if (images.length === 0) return;

  dialog.dataset.initialized = 'true';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeTrigger: HTMLImageElement | null = null;
  let activeSrc = '';
  let isClosing = false;
  let closeTimer: number | null = null;
  let savedHtmlOverflow = '';
  let savedBodyPaddingRight = '';
  let scrollLocked = false;

  const lockScroll = () => {
    if (scrollLocked) return;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    savedHtmlOverflow = document.documentElement.style.overflow;
    savedBodyPaddingRight = document.body.style.paddingRight;

    document.documentElement.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      const currentPadding = Number.parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
    scrollLocked = true;
  };

  const unlockScroll = () => {
    if (!scrollLocked) return;
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.paddingRight = savedBodyPaddingRight;
    scrollLocked = false;
  };

  const handleResize = () => {
    if (!dialog.open || !activeTrigger) return;
    applyDisplaySize(modalImg, activeTrigger, activeSrc, !captionEl.hidden);
  };

  const finalizeClose = () => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer);
      closeTimer = null;
    }
    window.removeEventListener('resize', handleResize);

    if (dialog.open) {
      dialog.close();
    }

    delete dialog.dataset.state;
    isClosing = false;
    unlockScroll();

    modalImg.onload = null;
    modalImg.removeAttribute('src');
    modalImg.alt = '';
    modalImg.style.width = '';
    modalImg.style.height = '';
    captionEl.textContent = '';
    captionEl.hidden = true;

    const triggerToRestore = activeTrigger;
    activeTrigger = null;
    activeSrc = '';
    triggerToRestore?.focus({ preventScroll: true });
  };

  const close = () => {
    if (!dialog.open || isClosing) return;

    if (prefersReducedMotion.matches) {
      finalizeClose();
      return;
    }

    isClosing = true;
    dialog.dataset.state = 'closing';

    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target !== dialog || event.propertyName !== 'opacity') return;
      dialog.removeEventListener('transitionend', onTransitionEnd);
      finalizeClose();
    };

    dialog.addEventListener('transitionend', onTransitionEnd);
    closeTimer = window.setTimeout(() => {
      dialog.removeEventListener('transitionend', onTransitionEnd);
      finalizeClose();
    }, CLOSE_FALLBACK_MS);
  };

  const open = (sourceImg: HTMLImageElement) => {
    if (document.documentElement.dataset.breakoutActive === 'true') return;
    if (dialog.open || isClosing) return;

    const src = sourceImg.currentSrc || sourceImg.src;
    if (!src) return;

    activeTrigger = sourceImg;
    activeSrc = src;

    const captionText =
      sourceImg.dataset.lightboxCaption?.trim() || sourceImg.alt.trim();
    const hasCaption = captionText.length > 0;

    modalImg.src = src;
    modalImg.alt = sourceImg.alt;

    if (hasCaption) {
      captionEl.textContent = captionText;
      captionEl.hidden = false;
    } else {
      captionEl.textContent = '';
      captionEl.hidden = true;
    }

    applyDisplaySize(modalImg, sourceImg, src, hasCaption);

    modalImg.onload = () => {
      if (dialog.open && activeTrigger === sourceImg) {
        applyDisplaySize(modalImg, sourceImg, src, hasCaption);
      }
    };

    lockScroll();
    window.addEventListener('resize', handleResize);

    if (prefersReducedMotion.matches) {
      dialog.dataset.state = 'open';
      dialog.showModal();
      return;
    }

    dialog.dataset.state = 'opening';
    dialog.showModal();

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (dialog.open && !isClosing) {
          dialog.dataset.state = 'open';
        }
      });
    });
  };

  for (const img of images) {
    const labelText = img.dataset.lightboxCaption?.trim() || img.alt.trim();
    img.dataset.zoomable = 'true';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-haspopup', 'dialog');
    img.setAttribute('aria-label', labelText ? `画像を拡大表示: ${labelText}` : '画像を拡大表示');

    img.addEventListener('click', () => {
      open(img);
    });

    img.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open(img);
      }
    });
  }

  closeBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    close();
  });

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });

  dialog.addEventListener('click', (event) => {
    const target = event.target as Node | null;
    if (!target) return;
    if (!captionEl.hidden && (target === captionEl || captionEl.contains(target))) {
      return;
    }
    close();
  });

  activeLightboxCleanup = () => {
    if (dialog.open || isClosing || scrollLocked) {
      finalizeClose();
    } else {
      window.removeEventListener('resize', handleResize);
    }
  };
}
