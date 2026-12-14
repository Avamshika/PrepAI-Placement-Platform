document.addEventListener('DOMContentLoaded', () => {
  const hasSession = Boolean(localStorage.getItem('prepAIAuth'));

  if (hasSession) {
    document.querySelectorAll('a[href*="/login/"], a[href*="/signup/"]').forEach((link) => {
      link.remove();
    });
  } else {
    document.querySelector('.dashboard-menu')?.remove();
  }

  const dashboardMenu = document.querySelector('.dashboard-menu');
  const dashboardToggle = document.getElementById('dashboardToggle');
  const dashboardDropdown = document.getElementById('dashboardDropdown');

  dashboardToggle?.addEventListener('click', () => {
    const isOpen = dashboardDropdown?.classList.toggle('active');
    dashboardToggle.setAttribute('aria-expanded', String(Boolean(isOpen)));
  });

  document.getElementById('logoutButton')?.addEventListener('click', () => {
    const clearSession = () => {
      localStorage.removeItem('prepAIAuth');
      window.location.reload();
    };
    if (window.prepaiFirebaseAuth) {
      window.prepaiFirebaseAuth.signOut().then(clearSession, clearSession);
    } else {
      clearSession();
    }
  });

  document.addEventListener('click', (event) => {
    if (dashboardMenu && !dashboardMenu.contains(event.target)) {
      dashboardDropdown?.classList.remove('active');
      dashboardToggle?.setAttribute('aria-expanded', 'false');
    }
  });

  const navbar = document.querySelector('.navbar');
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');
  const revealItems = document.querySelectorAll('.scroll-trigger');
  const faqItems = document.querySelectorAll('.faq-item');

  const toggleMenu = () => {
    const isOpen = navMenu?.classList.toggle('active');
    mobileToggle?.setAttribute('aria-expanded', String(Boolean(isOpen)));
  };

  mobileToggle?.addEventListener('click', toggleMenu);

  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      navMenu?.classList.remove('active');
      mobileToggle?.setAttribute('aria-expanded', 'false');
    });
  });

  const onScroll = () => {
    if (navbar) {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    }

    revealItems.forEach((item) => {
      const rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight - 80) {
        item.classList.add('active');
      }
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  faqItems.forEach((item) => {
    const button = item.querySelector('.faq-question');
    if (!button) return;

    button.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');

      faqItems.forEach((other) => {
        other.classList.remove('active');
      });

      if (!isOpen) {
        item.classList.add('active');
      }
    });
  });

  const reviewForm = document.getElementById('reviewForm');
  const reviewList = document.getElementById('reviewList');
  const reviewSummary = document.getElementById('reviewSummary');
  const reviewStorageKey = 'prepAIReviews';
  const currentUser = JSON.parse(localStorage.getItem('prepAIUser') || '{}');

  if (reviewForm && reviewList && reviewSummary) {
    const nameInput = document.getElementById('reviewName');
    const defaultName = currentUser.name || currentUser.fullName || '';
    if (nameInput) nameInput.value = defaultName;

    const getReviews = () => {
      try {
        const reviews = JSON.parse(localStorage.getItem(reviewStorageKey) || '[]');
        return Array.isArray(reviews) ? reviews : [];
      } catch {
        return [];
      }
    };

    const renderReviews = () => {
      const reviews = getReviews().sort((left, right) => right.createdAt - left.createdAt);
      const average = reviews.length
        ? (reviews.reduce((total, review) => total + review.rating, 0) / reviews.length).toFixed(1)
        : '0.0';
      reviewSummary.textContent = reviews.length
        ? `${average} / 5 from ${reviews.length} review${reviews.length === 1 ? '' : 's'}`
        : 'No ratings yet';
      reviewList.replaceChildren();

      if (!reviews.length) {
        const empty = document.createElement('p');
        empty.className = 'review-empty';
        empty.textContent = 'Be the first to share feedback about your study experience.';
        reviewList.append(empty);
        return;
      }

      reviews.slice(0, 8).forEach((review) => {
        const item = document.createElement('article');
        item.className = 'review-item';
        const header = document.createElement('div');
        header.className = 'review-item__head';
        const name = document.createElement('strong');
        name.textContent = review.name;
        const stars = document.createElement('span');
        stars.className = 'review-item__stars';
        stars.textContent = `${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}`;
        header.append(name, stars);
        const text = document.createElement('p');
        text.textContent = review.text;
        const date = document.createElement('time');
        date.className = 'review-item__date';
        date.dateTime = new Date(review.createdAt).toISOString();
        date.textContent = new Date(review.createdAt).toLocaleDateString();
        item.append(header, text, date);
        reviewList.append(item);
      });
    };

    reviewForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const rating = Number(reviewForm.querySelector('input[name="rating"]:checked')?.value);
      const name = nameInput.value.trim();
      const text = document.getElementById('reviewText').value.trim();
      const status = document.getElementById('reviewStatus');
      if (!rating || !name || text.length < 8) {
        status.textContent = 'Add your name, a star rating, and a little more detail.';
        return;
      }

      const authorKey = currentUser.uid || currentUser.email || name.toLowerCase();
      const reviews = getReviews();
      const existingIndex = reviews.findIndex((review) => review.authorKey === authorKey);
      const previousReview = existingIndex >= 0 ? reviews.splice(existingIndex, 1)[0] : null;
      reviews.unshift({
        authorKey,
        name: name.slice(0, 50),
        rating,
        text: text.slice(0, 500),
        createdAt: Date.now()
      });
      localStorage.setItem(reviewStorageKey, JSON.stringify(reviews.slice(0, 100)));
      reviewForm.reset();
      if (nameInput) nameInput.value = name;
      status.textContent = previousReview ? 'Your review has been updated.' : 'Thanks for sharing your feedback.';
      renderReviews();
    });

    renderReviews();
  }
});
