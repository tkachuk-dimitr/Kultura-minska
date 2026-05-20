/**
 * Культура Минска - Исправленный JS
 * Все теги теперь отображаются корректно
 */

let allEventsData = [];
let allAvailableTags = ['Все'];
let selectedTags = [];
let selectedDateStr = null;
let calendarVisible = false;
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let filtersInitialized = false;

document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    loadEventsData();
});

function initMobileMenu() {
    const burger = document.querySelector('.burger');
    const menu = document.querySelector('.menu');
    if (burger && menu) burger.addEventListener('click', () => menu.classList.toggle('active'));
}

async function loadEventsData() {
    try {
        const res = await fetch('data/events.xml');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        const text = await res.text();
        const parser = new DOMParser();
        const xml = parser.parseFromString(text, "text/xml");
        if (xml.querySelector('parsererror')) throw new Error('Ошибка парсинга XML');

        allEventsData = Array.from(xml.querySelectorAll('event'));
        console.log(`✅ Загружено событий: ${allEventsData.length}`);
        
        // Собираем ВСЕ теги из ВСЕХ событий
        collectAllTags();

        if (window.location.pathname.includes('event-detail.html')) {
            initDetailPage();
        } else {
            renderFilters();
            applyFilters();
        }
    } catch (err) {
        console.error('❌ Ошибка:', err);
        const grid = document.getElementById('events-grid');
        if (grid) grid.innerHTML = `<p style="color:#ef4444; text-align:center; padding:40px; grid-column:1/-1;">Ошибка: ${err.message}</p>`;
    }
}

// Отдельная функция для сбора всех тегов
function collectAllTags() {
    const tagSet = new Set(['Все']);
    
    allEventsData.forEach(ev => {
        const tags = ev.querySelectorAll('tags tag');
        tags.forEach(t => {
            // Очищаем: убираем пробелы по краям, схлопываем внутренние
            const cleanTag = t.textContent.trim().replace(/\s+/g, ' ');
            if (cleanTag.length > 0) {
                tagSet.add(cleanTag);
            }
        });
    });
    
    // Сортируем по алфавиту для стабильного порядка
    allAvailableTags = Array.from(tagSet).sort((a, b) => a.localeCompare(b, 'ru'));
    console.log(`✅ Загружено тегов: ${allAvailableTags.length}`, allAvailableTags);
}

function renderFilters() {
    const container = document.getElementById('filter-container');
    if (!container) return;

    container.innerHTML = `
        <div class="filter-bar">
            <div class="filter-tags">
                <button class="filter-btn ${selectedTags.length === 0 ? 'active' : ''}" data-tag="Все">Все</button>
                ${allAvailableTags.filter(t => t !== 'Все').map(tag => 
                    `<button class="filter-btn ${selectedTags.includes(tag) ? 'active' : ''}" data-tag="${tag}">${tag}</button>`
                ).join('')}
            </div>
            
            <div class="calendar-control ${calendarVisible ? 'active' : ''}" id="calendarControl">
                <button class="calendar-toggle-btn" id="calendarToggleBtn">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                    <span class="btn-text">${calendarVisible ? 'Скрыть календарь' : 'Фильтр по дате'}</span>
                    <svg class="btn-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                
                <div class="calendar-dropdown ${calendarVisible ? 'open' : ''}" id="calendar-dropdown"></div>
            </div>
        </div>
    `;

    if (!filtersInitialized) {
        container.addEventListener('click', (e) => {
            if (e.target.classList.contains('filter-btn')) {
                const tag = e.target.dataset.tag;
                if (tag === 'Все') selectedTags = [];
                else {
                    const idx = selectedTags.indexOf(tag);
                    idx > -1 ? selectedTags.splice(idx, 1) : selectedTags.push(tag);
                }
                renderFilters(); 
                applyFilters();
            }
        });
        filtersInitialized = true;
    }

    const toggleBtn = document.getElementById('calendarToggleBtn');
    const control = document.getElementById('calendarControl');
    
    if (toggleBtn) {
        toggleBtn.onclick = () => {
            calendarVisible = !calendarVisible;
            if (calendarVisible) { 
                control.classList.add('active');
                currentMonth = new Date().getMonth();
                currentYear = new Date().getFullYear();
            } else {
                control.classList.remove('active');
            }
            renderFilters(); 
            renderCalendarDropdown();
        };
    }
}

function renderCalendarDropdown() {
    const calContainer = document.getElementById('calendar-dropdown');
    if (!calContainer) return;
    if (!calendarVisible) { calContainer.innerHTML = ''; return; }

    const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

    calContainer.innerHTML = `
        <div class="calendar-block">
            <div class="calendar-header">
                <button class="cal-nav-btn" onclick="window.navigateCalendar(-1)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg></button>
                <span class="calendar-month-year">${months[currentMonth]} ${currentYear}</span>
                <button class="cal-nav-btn" onclick="window.navigateCalendar(1)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg></button>
            </div>
            <div class="calendar-weekdays">${weekdays.map(d => `<div class="weekday">${d}</div>`).join('')}</div>
            <div class="calendar-days" id="cal-days"></div>
            <div class="date-range-info">
                <span class="date-range-text">${selectedDateStr ? `Выбрана дата: <strong>${formatDate(selectedDateStr)}</strong>` : 'Выберите конкретный день'}</span>
                ${selectedDateStr ? `<button class="clear-dates-btn" onclick="window.clearSelectedDate()">✕ Сбросить</button>` : ''}
            </div>
        </div>
    `;
    renderDays();
}

function renderDays() {
    const container = document.getElementById('cal-days');
    if (!container) return;
    const firstDay = new Date(currentYear, currentMonth, 1);
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    let startDay = firstDay.getDay() - 1; if (startDay === -1) startDay = 6;
    const today = new Date(); const todayStr = formatDateForInput(today);
    let html = '';
    for (let i = 0; i < startDay; i++) html += '<div class="day empty"></div>';
    for (let d = 1; d <= daysInMonth; d++) {
        const curDate = new Date(currentYear, currentMonth, d);
        const dateStr = formatDateForInput(curDate);
        let cls = ['day'];
        if (dateStr === todayStr) cls.push('today');
        if (selectedDateStr && dateStr === selectedDateStr) cls.push('selected');
        html += `<div class="${cls.join(' ')}" onclick="window.selectDate('${dateStr}')">${d}</div>`;
    }
    container.innerHTML = html;
}

window.navigateCalendar = function(delta) {
    currentMonth += delta;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    else if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    renderCalendarDropdown();
};

window.selectDate = function(dateStr) {
    selectedDateStr = (selectedDateStr === dateStr) ? null : dateStr;
    renderCalendarDropdown(); 
    applyFilters();
};

window.clearSelectedDate = function() {
    selectedDateStr = null;
    renderCalendarDropdown(); 
    applyFilters();
};

function applyFilters() {
    const grid = document.getElementById('events-grid');
    if (!grid) return;
    let filtered = [...allEventsData];
    
    if (selectedTags.length > 0) {
        filtered = filtered.filter(ev => {
            const evTags = Array.from(ev.querySelectorAll('tags tag')).map(t => t.textContent.trim());
            const category = ev.querySelector('category')?.textContent.trim();
            return selectedTags.some(tag => evTags.includes(tag) || tag === category);
        });
    }
    
    if (selectedDateStr) {
        filtered = filtered.filter(ev => formatDateForInput(new Date(getText(ev, 'date_start'))) === selectedDateStr);
    }
    
    filtered.sort((a, b) => new Date(getText(a, 'date_start')) - new Date(getText(b, 'date_start')));
    
    const path = window.location.pathname;
    const isHome = path.endsWith('index.html') || path === '/' || path.endsWith('/');
    const limit = isHome ? 3 : filtered.length;
    
    renderCards(grid, filtered.slice(0, limit));
    updateHeaderInfo();
}

function updateHeaderInfo() {
    const title = document.querySelector('.section-title');
    if (!title) return;
    let parts = [];
    if (selectedTags.length) parts.push(`теги: ${selectedTags.join(', ')}`);
    if (selectedDateStr) parts.push(`дата: ${formatDate(selectedDateStr)}`);
    title.textContent = parts.length ? `События (${parts.join(' | ')})` : 'Предстоящие события';
}

function renderCards(container, events) {
    container.innerHTML = '';
    if (!events.length) { 
        container.innerHTML = '<p style="grid-column:1/-1; text-align:center; color:#888; padding:40px;">События не найдены</p>'; 
        return; 
    }

    events.forEach(ev => {
        const id = ev.getAttribute('id'); 
        const title = getText(ev, 'title'); 
        const date = getText(ev, 'date_start');
        const loc = getText(ev, 'location'); 
        const desc = getText(ev, 'short_desc'); 
        const img = getText(ev, 'image');
        
        // Собираем ВСЕ теги события
        let tags = Array.from(ev.querySelectorAll('tags tag')).map(t => t.textContent.trim()).filter(Boolean);
        if (tags.length === 0) {
            const cat = ev.querySelector('category')?.textContent.trim();
            if (cat) tags.push(cat);
        }

        const imgUrl = getImageUrl(img, tags[0] || 'Событие');

        // Генерируем HTML для каждого тега
        const tagsHtml = tags.map(tag => `<span class="card-tag">${tag}</span>`).join('');

        const card = document.createElement('article'); 
        card.className = 'card';
        card.onclick = () => window.location.href = `event-detail.html?id=${id}`;
        
        card.innerHTML = `
            <div class="card-img-wrapper">
                <img src="${imgUrl}" alt="${title}" loading="lazy" onerror="this.src='https://placehold.co/800x600/95A5A6/FFFFFF?text=Нет+фото'">
            </div>
            <div class="card-body">
                <div class="card-tags">${tagsHtml}</div>
                <h3>${title}</h3>
                <p class="card-desc">${desc}</p>
                <div class="card-meta">
                    <span class="meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                        ${date ? formatDate(date) : ''}
                    </span>
                    <span class="meta-item">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                        ${loc}
                    </span>
                </div>
            </div>
        `;
        container.appendChild(card);
    });
}
function initDetailPage() {
    const container = document.getElementById('event-detail'); 
    if (!container) return;
    const params = new URLSearchParams(window.location.search); 
    const id = params.get('id');
    const ev = allEventsData.find(e => e.getAttribute('id') === id);
    if (!ev) { 
        container.innerHTML = '<h2>Событие не найдено</h2><a href="events.html" class="btn">К списку</a>'; 
        return; 
    }
    renderDetailContent(container, ev); 
    renderOtherEvents(ev);
}

function renderDetailContent(container, ev) {
    const title = getText(ev, 'title'); 
    const img = getText(ev, 'image');
    
    // Собираем ВСЕ теги
    let allTags = Array.from(ev.querySelectorAll('tags tag')).map(t => t.textContent.trim()).filter(Boolean);
    const category = ev.querySelector('category')?.textContent.trim();
    if (category && !allTags.includes(category)) {
        allTags.unshift(category); // Добавляем category первым
    }
    
    const desc = getText(ev, 'short_desc'); 
    const fullDesc = getText(ev, 'full_desc');
    const price = getText(ev, 'price'); 
    const loc = getText(ev, 'location');
    const dur = getText(ev, 'duration'); 
    const dStart = getText(ev, 'date_start'); 
    const dEnd = getText(ev, 'date_end');
    
    let dateStr = dStart ? formatDate(dStart) : '';
    if (dEnd && dStart !== dEnd) dateStr += ` - ${formatDate(dEnd)}`;
    const imgUrl = getImageUrl(img, allTags[0] || 'Событие');

    // Генерируем HTML для всех тегов
    const allTagsHtml = allTags.map(tag => `<span class="detail-tag">${tag}</span>`).join('');

    container.innerHTML = `
        <button class="back-btn" onclick="window.location.href='events.html'">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            Назад к событиям
        </button>
        <div class="detail-layout">
            <div class="detail-main">
                <img src="${imgUrl}" alt="${title}" class="detail-hero-img" onerror="this.src='https://placehold.co/800x600/95A5A6/FFFFFF?text=Нет+фото'">
                
                <div class="detail-tags-wrapper">${allTagsHtml}</div>
                
                <h1 class="detail-title">${title}</h1>
                <p class="detail-subtitle">${desc}</p>
                <div class="detail-about">
                    <h2>О событии</h2>
                    <p>${fullDesc}</p>
                </div>
            </div>
            <aside class="sidebar">
                <h3 class="sidebar-title">Детали события</h3>
                ${renderSidebarItem('calendar', 'Дата', dateStr || 'Уточняется')}
                ${renderSidebarItem('location', 'Место проведения', loc)}
                ${renderSidebarItem('clock', 'Продолжительность', dur || 'Не указана')}
                ${renderSidebarItem('dollar', 'Стоимость', price)}
                ${renderSidebarItem('tag', 'Категория', allTags[0] || '—')}
                <div class="sidebar-divider"></div>
                <button class="btn-ticket" id="actionBtn">Получить билеты</button>
                <p class="ticket-note" id="ticketNote">Билеты доступны на месте или онлайн</p>
            </aside>
        </div>
    `;
    
    document.getElementById('actionBtn').onclick = () => handleTicketAction(ev);
}

function handleTicketAction(event) {
    const tags = Array.from(event.querySelectorAll('tags tag')).map(t => t.textContent);
    const category = event.querySelector('category')?.textContent;
    const allTypes = [...tags, category].filter(Boolean);
    const bookingTypes = ['Кино', 'Театр', 'Спектакль', 'Балет', 'Оркестр', 'Джаз', 'Концерт'];
    
    if (allTypes.some(type => bookingTypes.some(b => type.includes(b)))) {
        openSeatMapModal(event);
    } else {
        showOnSiteInfo();
    }
}

function showOnSiteInfo() {
    const btn = document.getElementById('actionBtn'); 
    const note = document.getElementById('ticketNote');
    btn.textContent = 'Вход свободный / Касса на месте'; 
    btn.style.background = '#10B981'; 
    btn.onclick = null;
    note.textContent = 'Для этого мероприятия предварительная покупка не требуется.';
}

function openSeatMapModal(event) {
    const priceStr = getText(event, 'price'); 
    const priceMatch = priceStr.match(/\d+/);
    const basePrice = priceMatch ? parseInt(priceMatch[0]) : 25;
    
    document.body.insertAdjacentHTML('beforeend', `
        <div id="ticketModal" class="modal-overlay"><div class="modal-box"><button class="modal-close" onclick="closeModal()">✕</button>
        <h2>Выбор мест</h2><p class="modal-event-name">${getText(event, 'title')}</p><div class="screen">ЭКРАН / СЦЕНА</div>
        <div class="seats-container" id="seatsGrid"></div><div class="modal-footer"><div class="total-price">Итого: <span id="totalAmount">0</span> BYN</div><button class="btn-buy-final" onclick="confirmBooking()">Оплатить</button></div></div></div>`);
    
    injectModalStyles();
    const grid = document.getElementById('seatsGrid');
    for (let r = 1; r <= 6; r++) {
        for (let c = 1; c <= 8; c++) {
            const seat = document.createElement('div'); 
            seat.className = 'seat'; 
            seat.textContent = `${r}-${c}`; 
            seat.dataset.price = basePrice;
            if (Math.random() < 0.3) {
                seat.classList.add('occupied');
            } else {
                seat.onclick = () => { 
                    seat.classList.toggle('selected'); 
                    updateTotal(); 
                };
            }
            grid.appendChild(seat);
        }
    }
}

window.toggleSeat = function(s){ s.classList.toggle('selected'); updateTotal(); }

function updateTotal(){ 
    let t=0; 
    document.querySelectorAll('.seat.selected').forEach(s=>t+=parseInt(s.dataset.price)); 
    document.getElementById('totalAmount').textContent=t; 
}

window.confirmBooking = function(){ 
    const c=document.querySelectorAll('.seat.selected').length; 
    if(c===0){alert('Выберите место');return;} 
    alert(`Забронировано ${c} мест.`); 
    closeModal(); 
}

window.closeModal = function(){ 
    const m=document.getElementById('ticketModal'); 
    if(m)m.remove(); 
}

function injectModalStyles(){ 
    if(document.getElementById('modalStyles'))return; 
    const s=document.createElement('style'); 
    s.id='modalStyles'; 
    s.textContent=`.modal-overlay{position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);z-index:1000;display:flex;align-items:center;justify-content:center}.modal-box{background:white;padding:30px;border-radius:16px;width:90%;max-width:500px;position:relative;text-align:center}.modal-close{position:absolute;top:15px;right:15px;background:none;border:none;font-size:24px;cursor:pointer}.modal-event-name{color:#5B34EA;font-weight:600;margin-bottom:20px}.screen{background:#E5E7EB;height:10px;margin:0 auto 30px;width:80%;border-radius:10px;box-shadow:0 5px 15px rgba(0,0,0,0.2)}.seats-container{display:grid;grid-template-columns:repeat(8,1fr);gap:8px;margin-bottom:20px;justify-items:center}.seat{width:35px;height:35px;background:#E5E7EB;border-radius:8px 8px 2px 2px;display:flex;align-items:center;justify-content:center;font-size:10px;cursor:pointer;transition:0.2s}.seat:hover:not(.occupied){background:#C7D2FE}.seat.selected{background:#5B34EA;color:white}.seat.occupied{background:#D1D5DB;cursor:not-allowed;color:#9CA3AF}.modal-footer{display:flex;justify-content:space-between;align-items:center;border-top:1px solid #E5E7EB;padding-top:20px}.total-price{font-size:18px;font-weight:700}.btn-buy-final{padding:10px 24px;background:#5B34EA;color:white;border:none;border-radius:8px;cursor:pointer;font-weight:600}`; 
    document.head.appendChild(s); 
}

function renderSidebarItem(icon, label, value) {
    const icons = {
        calendar:'<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
        location:'<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle>',
        clock:'<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>',
        dollar:'<line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>',
        tag:'<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line>'
    };
    return `<div class="sidebar-item"><div class="sidebar-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icons[icon]}</svg></div><div class="sidebar-text"><span class="sidebar-label">${label}</span><span class="sidebar-value">${value}</span></div></div>`;
}

function renderOtherEvents(currentEv) {
    const mainEl = document.querySelector('main') || document.body; 
    let section = mainEl.querySelector('.other-events-section');
    if (!section) { 
        section = document.createElement('section'); 
        section.className = 'other-events-section'; 
        mainEl.appendChild(section); 
    }
    let container = section.querySelector('#other-events-grid'); 
    if (!container) { 
        container = document.createElement('div'); 
        container.id = 'other-events-grid'; 
        container.className = 'other-grid'; 
        section.appendChild(container); 
    }
    let title = section.querySelector('.other-title'); 
    if (!title) { 
        title = document.createElement('h2'); 
        title.className = 'other-title'; 
        title.textContent = 'Другие события'; 
        section.insertBefore(title, container); 
    }
    let others = allEventsData.filter(e => e.getAttribute('id') !== currentEv.getAttribute('id')); 
    if (!others.length) { 
        section.style.display = 'none'; 
        return; 
    }
    others = others.sort(() => 0.5 - Math.random()).slice(0, 3); 
    section.style.display = 'block'; 
    renderCards(container, others);
}

function getText(parent, tag) { 
    const node = parent?.querySelector(tag); 
    return node?.textContent?.trim() || ''; 
}

function formatDate(str) { 
    if (!str) return ''; 
    return new Date(str).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }); 
}

function formatDateForInput(date) { 
    if (!date) return ''; 
    const d = new Date(date); 
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; 
}

function getImageUrl(img, badge) { 
    if (img && !img.includes('null')) return img; 
    const colors = { 'Музыка': 'FFB347', 'Театр': '5B34EA', 'Искусство': '4ECDC4', 'Фестиваль': 'FF6B9D', 'Кино': 'E74C3C', 'Литература': '9B59B6' }; 
    return `https://placehold.co/800x600/${colors[badge] || '95A5A6'}/FFFFFF?text=${encodeURIComponent(badge)}`; 
}