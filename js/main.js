// ===== Welcome screen (home only) =====
(function () {
    var welcome = document.getElementById('welcome');
    var button = document.getElementById('enter-home');
    if (document.documentElement.classList.contains('from-garden')) return;
    if (!welcome || !button || (location.hash && location.hash !== '#home')) return;
    var name = welcome.querySelector('.welcome-name');
    if (name) name.textContent = CONFIG.name;
    welcome.hidden = false;
    welcome.querySelector('.garden-button').focus();
    button.addEventListener('click', function () {
        welcome.classList.add('is-leaving');
        window.setTimeout(function () {
            welcome.hidden = true;
            var homeName = document.getElementById('home-name');
            if (homeName) { homeName.setAttribute('tabindex', '-1'); homeName.focus(); }
        }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 750);
    });
})();

// ===== Page switching =====
(function () {
    var tabs = document.querySelectorAll('.nav-tab');
    var pages = document.querySelectorAll('.page');

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            var target = this.getAttribute('data-page');
            tabs.forEach(function (t) { t.classList.remove('active'); });
            this.classList.add('active');
            pages.forEach(function (p) {
                p.classList.remove('active');
                if (p.id === 'page-' + target) {
                    p.classList.add('active');
                    p.style.animation = 'none';
                    p.offsetHeight;
                    p.style.animation = '';
                }
            });
        });
    });
})();

// ===== Open page from URL hash (index.html#blog) =====
(function () {
    var page = (location.hash || '').replace('#', '');
    if (!page) return;
    var tab = document.querySelector('.nav-tab[data-page="' + page + '"]');
    if (tab) tab.click();
})();

// ===== Render home page from CONFIG =====
(function () {
    var C = CONFIG;

    // Document title & brand
    document.title = C.name + ' — Personal Site';
    var brand = document.querySelector('.nav-brand');
    if (brand) brand.textContent = C.name;

    // Avatar with fallback
    var avatar = document.getElementById('avatar-img');
    var fallback = document.querySelector('.avatar-fallback');
    if (fallback) {
        fallback.textContent = C.name.split(' ').map(function (w) { return w[0]; }).join('').toUpperCase().slice(0, 2);
    }
    if (avatar && C.avatar) {
        function showImage() {
            avatar.style.display = '';
            if (fallback) fallback.style.display = 'none';
        }
        function showFallback() {
            avatar.style.display = 'none';
            if (fallback) fallback.style.display = 'flex';
        }
        avatar.onerror = showFallback;
        avatar.onload = showImage;
        avatar.src = C.avatar;
        // Handle cached image (already loaded before onload set)
        if (avatar.complete && avatar.naturalWidth > 0) {
            showImage();
        } else if (avatar.complete && avatar.naturalWidth === 0) {
            showFallback();
        }
    } else if (fallback) {
        fallback.style.display = 'flex';
    }

    // Name & bio
    var nameEl = document.getElementById('home-name');
    if (nameEl) nameEl.textContent = C.name;
    var bioEl = document.getElementById('home-bio');
    var researchEl = document.getElementById('home-research');
    var bioParts = String(C.bio || '').split(/\s*Research Fields:\s*/i);
    if (bioEl) bioEl.textContent = bioParts[0];
    if (researchEl && bioParts.length > 1) {
        var fields = bioParts.slice(1).join('Research Fields: ').split(',').map(function (field) { return field.trim(); }).filter(Boolean);
        if (fields.length) {
            researchEl.innerHTML = '<span class="research-label">Research Fields:</span>' + fields.map(function (field) {
                return '<span class="research-tag">' + escapeHTML(field) + '</span>';
            }).join('');
        }
    }

    // Experience
    var expList = document.getElementById('home-experience');
    if (expList && C.experience) {
        var html = '';
        C.experience.forEach(function (item) {
            if (item.year === 'Prospective') {
                html += '<details class="prospective"><summary><span class="prospective-title">Click to view my prospective study</span>'
                      + '<span class="prospective-icon" aria-hidden="true"></span></summary>'
                      + '<div class="prospective-detail"><p>' + escapeHTML(item.desc) + '</p></div></details>';
                return;
            }
            var desc = escapeHTML(item.desc);
            if (item.year === '2023 — Now') {
                desc = desc.replace('Beijing Normal University', '<a class="school-link" href="https://en.wikipedia.org/wiki/Beijing_Normal_University" target="_blank" rel="noopener noreferrer">Beijing Normal University</a>');
            }
            html += '<div class="exp-item">'
                  + '<span class="exp-year">' + escapeHTML(item.year) + '</span>'
                  + '<span class="exp-desc">' + desc + '</span>'
                  + '</div>';
        });
        expList.innerHTML = html;
    }

    // Social links
    var linksEl = document.getElementById('home-links');
    if (linksEl && C.links) {
        var html = '';
        C.links.forEach(function (link) {
            var svg = getIcon(link.type);
            var cls = link.type === 'phone' ? 'link-phone' : '';
            var tooltip = link.type === 'phone' ? ' data-tooltip="' + escapeAttr(link.label) + '"' : '';
            var title = link.type !== 'phone' ? ' title="' + escapeAttr(link.label) + '"' : '';
            html += '<a href="' + escapeAttr(link.href) + '" class="' + cls + '"' + tooltip + title + ' target="_blank" rel="noopener">' + svg + '</a>';
        });
        linksEl.innerHTML = html;
    }

    // Footer
    var footer = document.querySelector('.footer p');
    if (footer) {
        footer.innerHTML = '&copy; ' + new Date().getFullYear() + ' ' + escapeHTML(C.name);
    }
})();

// ===== Render Shelf (Learning) page from CONFIG =====
(function () {
    var notesGrid = document.getElementById('notes-grid');
    if (notesGrid && CONFIG.notes) {
        notesGrid.innerHTML = renderCards(CONFIG.notes);
    }
    var tutoringGrid = document.getElementById('tutoring-grid');
    if (tutoringGrid && CONFIG.tutoring) {
        tutoringGrid.innerHTML = renderCards(CONFIG.tutoring);
    }
})();

// ===== Render Work page from CONFIG =====
(function () {
    var workGrid = document.getElementById('work-grid');
    if (workGrid && CONFIG.work) {
        workGrid.innerHTML = renderWorkCards(CONFIG.work);
    }
})();

// ===== Render Blog page from blog/posts.js =====
(function () {
    var list = document.getElementById('blog-list');
    var select = document.getElementById('blog-sort');
    if (!list) return;

    var posts = window.BLOG_POSTS || [];
    if (!posts.length) {
        list.innerHTML = '<p class="blog-empty">No posts yet.</p>';
        return;
    }

    function render(order) {
        var items = posts.slice().sort(function (a, b) {
            var da = a.date || '';
            var db = b.date || '';
            if (da === db) return a.title < b.title ? -1 : 1;
            var cmp = da < db ? -1 : 1;
            return order === 'asc' ? cmp : -cmp;
        });

        var html = '';
        items.forEach(function (item) {
            var tags = '';
            (item.tags || []).forEach(function (t) { tags += '<span>' + escapeHTML(t) + '</span>'; });
            html += '<article class="blog-row">'
                  + '<time class="blog-date" datetime="' + escapeAttr(item.date || '') + '">' + escapeHTML(item.date || '—') + '</time>'
                  + '<div class="blog-body">'
                  + '<h3>' + escapeHTML(item.title) + '</h3>'
                  + '<p>' + escapeHTML(item.desc) + '</p>'
                  + '<div class="card-tags">' + tags + '</div>'
                  + '</div>'
                  + '<a class="btn-download btn-view" href="' + escapeAttr(item.url) + '" target="_blank" rel="noopener">View</a>'
                  + '</article>';
        });
        list.innerHTML = html;
    }

    render(select ? select.value : 'desc');
    if (select) {
        select.addEventListener('change', function () { render(this.value); });
    }
})();

// ===== Downloads =====
(function () {
    document.addEventListener('click', function (e) {
        var btn = e.target.closest('.btn-download');
        if (!btn || btn.classList.contains('btn-view')) return;
        e.preventDefault();
        var a = document.createElement('a');
        a.href = btn.getAttribute('data-file');
        a.download = '';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });
})();

// ===== Helpers =====
function renderWorkCards(items) {
    return items.map(function (item) {
        var tags = (item.tags || []).map(function (tag) {
            return '<span>' + escapeHTML(tag) + '</span>';
        }).join('');
        var year = item.year
            ? '<span class="work-year">' + escapeHTML(item.year) + '</span>'
            : '';
        var actions = '';
        if (item.lab) {
            actions += '<a class="btn-download btn-view" href="' + escapeAttr(item.lab) + '">Try the Demo</a>';
        } else if (item.link) {
            actions += '<a class="btn-download btn-view" href="' + escapeAttr(item.link) + '" target="_blank" rel="noopener">Open project</a>';
        }
        if (item.pdf) {
            actions += '<a class="card-secondary" href="' + escapeAttr(item.pdf) + '" target="_blank" rel="noopener" type="application/pdf">Preview One-page PDF</a>';
        }
        if (item.github) {
            actions += '<a class="card-secondary" title="Brief2BI on GitHub" aria-label="Brief2BI on GitHub" href="' + escapeAttr(item.github) + '" target="_blank" rel="noopener"><img width="24" height="24" alt="GitHub" src="assets/github-mark.png"></a>';
        }
        if (item.link && item.lab) {
            var isZip = /\.zip(?:[?#]|$)/i.test(item.link);
            actions += isZip
                ? '<a class="card-secondary" href="' + escapeAttr(item.link) + '" download>Download ZIP</a>'
                : '<a class="card-secondary" href="' + escapeAttr(item.link) + '" target="_blank" rel="noopener">Project overview</a>';
        }
        return '<article class="work-item">'
            + '<div class="work-icon"><img src="' + escapeAttr(item.image) + '" alt="" loading="lazy"></div>'
            + '<div class="work-content">'
            + '<div class="work-heading"><h3>' + escapeHTML(item.title) + '</h3>' + year + '</div>'
            + (item.desc ? '<p>' + escapeHTML(item.desc) + '</p>' : '')
            + (tags ? '<div class="work-tags">' + tags + '</div>' : '')
            + (actions ? '<div class="work-actions">' + actions + '</div>' : '')
            + '</div></article>';
    }).join('');
}

function renderCards(items) {
    var html = '';
    items.forEach(function (item) {
        var tags = '';
        item.tags.forEach(function (t) { tags += '<span>' + escapeHTML(t) + '</span>'; });
        var status = item.status
            ? '<div class="card-status">' + escapeHTML(item.status) + '</div>'
            : '';
        var action;
        if (item.lab) {
            action = '<div class="card-actions">'
                   + '<a class="btn-download btn-view" href="' + escapeAttr(item.lab) + '">Try the demo</a>'
                   + (item.pdf
                        ? '<a class="card-secondary" href="' + escapeAttr(item.pdf) + '" target="_blank" rel="noopener" type="application/pdf">Preview One-page PDF</a>'
                        : '')
                   + (item.link
                        ? '<a class="card-secondary" href="' + escapeAttr(item.link) + '" target="_blank" rel="noopener">Project overview</a>'
                        : '')
                   + '</div>';
        } else if (item.file) {
            action = '<div class="card-actions">'
                   + '<a class="btn-download btn-view" href="' + escapeAttr(item.file) + '" target="_blank" rel="noopener">View</a>'
                   + '<button class="btn-download" data-file="' + escapeAttr(item.file) + '" data-label="' + escapeAttr(item.title) + '">Download</button>'
                   + '</div>';
        } else if (item.link) {
            action = '<a class="btn-download btn-view" href="' + escapeAttr(item.link) + '" target="_blank" rel="noopener">View</a>';
        } else {
            action = '<button class="btn-download" data-file="' + escapeAttr(item.file) + '" data-label="' + escapeAttr(item.title) + '">Download file</button>';
        }
        html += '<article class="card">'
              + '<div class="card-preview"><img src="' + escapeAttr(item.image) + '" alt="' + escapeAttr(item.title) + '" onerror="this.style.display=\'none\'"></div>'
              + '<div class="card-body">'
              + '<h3>' + escapeHTML(item.title) + '</h3>'
              + status
              + '<p>' + escapeHTML(item.desc) + '</p>'
              + '<div class="card-tags">' + tags + '</div>'
              + action
              + '</div></article>';
    });
    return html;
}

function escapeHTML(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeAttr(str) {
    return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// SVG icons
function getIcon(type) {
    switch (type) {
        case 'github':
            return '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>';
        case 'email':
            return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 4L12 13 2 4"/></svg>';
        case 'phone':
            return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
        default:
            return '';
    }
}
