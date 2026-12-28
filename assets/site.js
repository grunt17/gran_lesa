(() => {
  'use strict';

  if (document.documentElement.hasAttribute('data-calculator-redirect')) {
    location.replace(`index.html${location.search}#calculator`);
    return;
  }

  // Compatibility with links published by the preceding single-file version.
  const legacyQuery = new URLSearchParams(location.search);
  const legacyPage = legacyQuery.get('page');
  const legacyPages = new Set(['index','calculator','projects','works','products','production','video','contacts','request','privacy','consent','terms','project-kedr','project-tihaya','project-bereg','project-ugol']);
  if ((location.pathname.endsWith('/') || location.pathname.endsWith('/index.html')) && legacyPages.has(legacyPage)) {
    legacyQuery.delete('page');
    const query = legacyQuery.toString();
    const hash = location.hash || (legacyPage === 'index' && (legacyQuery.has('type') || legacyQuery.has('area')) ? '#calculator' : '');
    location.replace(legacyPage + '.html' + (query ? '?' + query : '') + hash);
    return;
  }
  const config = window.GRANLES ?? {};
  const params = new URLSearchParams(location.search);
  const select = (query) => document.querySelector(query);
  const all = (query) => [...document.querySelectorAll(query)];
  const telegram = `https://t.me/${config.botUsername || 'GranLesaDemoBot'}`;
  const contactPhone = '+79950093945';
  const ecosystem = config.ecosystemApi?.replace(/\/$/, '') || '';
  const ecosystemConfig = ecosystem ? fetch(ecosystem + '/api/v1/public/config', {
    signal: AbortSignal.timeout(6000),
  }).then(response => {
    if (!response.ok) throw new Error();
    return response.json();
  }).catch(() => null) : Promise.resolve(null);
  for (const button of all('[data-bot-start]')) {
    button.href = telegram + '?' + new URLSearchParams({start: `site__${button.dataset.botStart}`});
    button.hidden = false;
  }
  const money = new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
  });

  const menu = select('.menu-toggle');
  menu.addEventListener('click', () => {
    const isOpen = select('#nav').classList.toggle('is-open');
    menu.setAttribute('aria-expanded', String(isOpen));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      select('#nav').classList.remove('is-open');
      menu.setAttribute('aria-expanded', 'false');
      menu.focus();
    }
  });

  const filters = all('[data-filter]');
  for (const filter of filters) {
    filter.addEventListener('click', () => {
      for (const button of filters) {
        button.setAttribute('aria-pressed', String(button === filter));
      }
      for (const card of all('[data-type]')) {
        card.hidden = filter.dataset.filter !== 'all' && card.dataset.type !== filter.dataset.filter;
      }
    });
  }

  const whatsapp = 'https://wa.me/' + contactPhone.slice(1) + '?' + new URLSearchParams({
    text: 'Здравствуйте! Хочу обсудить проект строительства дома с компанией „Грань Леса“.',
  });

  function bindMaxPhone(button, status) {
    button.addEventListener('click', async () => {
      const instructions = `Найдите ${contactPhone} в разделе «Контакты» приложения MAX.`;
      status.textContent = instructions;
      try {
        await navigator.clipboard.writeText(contactPhone);
        status.textContent = 'Номер скопирован. ' + instructions;
      } catch {
        // The visible number is also available when clipboard access is denied.
      }
    });
  }

  async function bindContacts() {
    const settings = await ecosystemConfig;
    const maxUrl = config.social?.max || settings?.max;
    const links = {telegram: telegram + '?start=website', whatsapp, max: maxUrl};
    for (const item of all('[data-channel]')) {
      const channel = item.dataset.channel;
      const url = links[channel];
      if (!url) {
        if (channel !== 'max') continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = item.className;
        button.dataset.channel = channel;
        button.title = 'Скопировать номер для поиска в MAX';
        button.append(...item.childNodes);
        const status = document.createElement('span');
        status.className = 'muted';
        status.setAttribute('role', 'status');
        item.replaceWith(button, status);
        bindMaxPhone(button, status);
        continue;
      }
      const link = document.createElement('a');
      link.href = url;
      link.className = item.className;
      link.dataset.channel = channel;
      link.append(...item.childNodes);
      item.replaceWith(link);
    }
    const copy = select('[data-copy-phone]');
    if (copy && maxUrl) {
      const max = document.createElement('a');
      max.className = copy.className;
      max.href = maxUrl;
      max.textContent = 'Открыть MAX';
      copy.replaceWith(max);
    } else if (copy) {
      bindMaxPhone(copy, select('[data-copy-result]'));
    }
    const host = select('[data-ecosystem-contact]');
    if (host) {
      for (const [label, start] of [
        ['Записаться в Telegram', 'website_consultation'], ['Обсудить проект в Telegram', 'website_project'],
      ]) {
        const link = document.createElement('a');
        link.className = 'btn outline';
        link.href = telegram + '?' + new URLSearchParams({start});
        link.textContent = label + ' ↗';
        host.append(link);
      }
    }
  }
  bindContacts();

  async function refreshCatalog() {
    const grid = select('[data-ecosystem-catalog]');
    if (!ecosystem || !grid) return;
    try {
      const response = await fetch(ecosystem + '/api/v1/projects', {signal: AbortSignal.timeout(6000)});
      if (!response.ok) return;
      const rows = await response.json();
      const existing = new Map([...grid.children].map(card => [
        card.querySelector('a').getAttribute('href').replace('project-', '').replace('.html', ''), card,
      ]));
      const sample = grid.firstElementChild;
      const selected = select('[data-filter][aria-pressed="true"]')?.dataset.filter || 'all';
      const displayed = rows.map(row => {
        const card = (existing.get(row.id) || sample).cloneNode(true);
        const anchor = card.querySelector('a');
        const picture = card.querySelector('img');
        card.dataset.type = row.kind;
        card.hidden = selected !== 'all' && selected !== row.kind;
        if (!existing.has(row.id)) anchor.href = 'request.html?' + new URLSearchParams({topic: row.kind, project: row.id});
        card.querySelector('h3').textContent = row.title;
        card.querySelector('.project-info p').textContent = `${row.area} м² · Этажей: ${row.floors}`;
        card.querySelector('.chip').textContent = (row.kind === 'house' ? 'Дом' : 'Баня') + ' · концепция';
        picture.alt = `Визуальная концепция «${row.title}»`;
        if (row.image_url) {
          picture.removeAttribute('srcset');
          picture.src = new URL(row.image_url, ecosystem + '/').href;
        } else if (!existing.has(row.id)) {
          picture.removeAttribute('srcset');
          picture.src = 'assets/hero.jpg';
        }
        return card;
      });
      grid.replaceChildren(...displayed);
      if (!rows.length) grid.textContent = 'В каталоге пока нет опубликованных проектов.';
    } catch {
      // Keep the checked-in catalog available when the back office is unreachable.
    }
  }
  refreshCatalog();

  const contact = config.contact ?? {};
  const content = {
    operator: contact.name && [contact.name, contact.address, contact.email].join(', '),
    operatorEmail: contact.email && `Обращения принимаются по адресу ${contact.email}.`,
    retention: config.retentionDays && `Срок обработки — до ${config.retentionDays} календарных дней.`,
    companyContact: [contact.phone, contact.email].filter(Boolean).join(' · '),
    companyAddress: contact.address,
    companyDetails: contact.name && [contact.name, `ИНН ${contact.inn}`, `ОГРН / ОГРНИП ${contact.ogrn}`].join(', '),
  };
  for (const [key, value] of Object.entries(content)) {
    if (!value) continue;
    const attribute = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
    for (const element of all(`[data-${attribute}]`)) element.textContent = value;
  }
  if (config.leadEnabled) {
    for (const notice of all('[data-legal-notice]')) {
      notice.textContent = `Редакция ${config.consentVersion}.`;
    }
  }

  function setOption(input, value) {
    if ([...input.options].some((option) => option.value === value)) input.value = value;
  }

  const calculator = select('#calculator-form');
  if (calculator) {
    const fields = calculator.elements;
    setOption(fields.type, params.get('type'));
    setOption(fields.floors, params.get('floors'));
    if (/^\d+$/.test(params.get('area') ?? '')) fields.area.value = params.get('area');
    const rates = { frame: 41000, timber: 51000, glulam: 66000, log: 60000 };
    const packages = { shell: 0.73, warm: 1, finish: 1.48 };
    const button = select('.estimate .btn');
    const output = select('#total');
    const breakdown = select('#breakdown');

    function updateEstimate() {
      breakdown.replaceChildren();
      if (!fields.area.validity.valid) {
        output.value = 'Введите площадь от 20 до 400 м²';
        button.href = 'request.html';
        return;
      }
      const area = fields.area.valueAsNumber;
      const structure = Math.round(area * rates[fields.material.value] * packages[fields.package.value]
        * (fields.type.value === 'bath' ? 1.13 : 1) * (fields.floors.value === '2' ? 1.08 : 1));
      const foundation = fields.foundation.checked ? area * 6500 : 0;
      const terrace = fields.terrace.checked ? 320000 : 0;
      const items = [['Строительство', structure], ['Фундамент', foundation], ['Терраса', terrace]];
      output.value = money.format(structure + foundation + terrace);
      for (const [name, price] of items.filter(([, cost]) => cost)) {
        const row = document.createElement('div');
        const label = document.createElement('dt');
        const value = document.createElement('dd');
        label.textContent = name;
        value.textContent = money.format(price);
        row.append(label, value);
        breakdown.append(row);
      }
      const label = (field) => fields[field].selectedOptions[0].textContent;
      const summary = [label('type'), `${area} м²`, label('floors'), label('material'),
        label('package'), foundation && 'с фундаментом', terrace && 'с террасой',
        `Ориентир ${output.value}`].filter(Boolean).join(', ');
      button.href = `request.html?${new URLSearchParams({ topic: 'estimate', estimate: summary })}`;
    }
    calculator.addEventListener('input', updateEstimate);
    calculator.addEventListener('submit', (event) => event.preventDefault());
    updateEstimate();
  }

  const lead = select('#lead');
  if (lead) {
    const fields = lead.elements;
    const status = select('#lead-status');
    const submit = select('#submit-lead');
    const group = select('#lead-fields');
    let previousBody = '';
    let requestId = '';
    setOption(fields.topic, params.get('topic'));
    if (fields.topic.value === 'estimate') fields.message.value = (params.get('estimate') ?? '').slice(0, 400);
    let live = config.leadEnabled && !ecosystem;
    let approvedVersion = config.consentVersion;
    function toggleIntake() {
      if (live) {
        status.textContent = '';
        submit.firstChild.textContent = 'Отправить заявку ';
      }
      group.disabled = false;
    }
    if (ecosystem) {
      ecosystemConfig.then(settings => {
        live = Boolean(settings?.intake);
        if (live) {
          approvedVersion = settings.consent_version;
          lead.querySelector('a[href="consent.html"]').href = ecosystem + settings.consent;
          lead.querySelector('a[href="privacy.html"]').href = ecosystem + settings.policy;
        } else if (!settings) {
          status.textContent = 'Сервис заявок временно недоступен.';
          return;
        }
        toggleIntake();
      });
    } else {
      toggleIntake();
    }
    fields.phone.addEventListener('input', () => fields.phone.setCustomValidity(''));
    fields.name.addEventListener('input', () => fields.name.setCustomValidity(''));
    lead.addEventListener('submit', async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(lead));
      if (data.name.trim().length < 2) {
        fields.name.setCustomValidity('Введите имя, минимум два символа.');
        fields.name.reportValidity();
        return;
      }
      if (!/^[+\d ()-]{10,24}$/.test(data.phone) || !/^\d{10,15}$/.test(data.phone.replace(/\D/g, ''))) {
        fields.phone.setCustomValidity('Введите телефон с 10–15 цифрами.');
        fields.phone.reportValidity();
        return;
      }
      if (!live) {
        status.textContent = 'Поля заполнены корректно. В демонстрационном режиме данные не отправляются и не сохраняются.';
        return;
      }
      data.consent = data.consent === 'on';
      data.version = approvedVersion;
      const serialized = JSON.stringify(data);
      if (serialized !== previousBody || !requestId) {
        previousBody = serialized;
        requestId = crypto.randomUUID();
      }
      const payload = ecosystem ? {
        request_key: requestId, name: data.name, phone: data.phone,
        service: data.topic, message: data.message, consent: data.consent,
        project_id: params.get('project'), consent_version: approvedVersion, middle_name_check: data.middle_name_check,
      } : { ...data, requestId };
      group.disabled = true;
      status.textContent = 'Отправляем заявку…';
      try {
        const response = await fetch(ecosystem ? ecosystem + '/api/v1/leads/website' : '/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const received = await response.json();
        if (!response.ok || !received.id) throw new Error(
          typeof received.detail === 'string' ? received.detail : 'Проверьте поля и попробуйте ещё раз.',
        );
        lead.reset();
        previousBody = ''; requestId = '';
        status.textContent = received.number ? `Заявка ${received.number} принята. Мы свяжемся с вами.` :
          'Заявка принята. Мы свяжемся с вами по указанному телефону.';
      } catch (error) {
        status.textContent = `Не удалось отправить заявку. ${error.message}`;
      } finally {
        group.disabled = false;
      }
    });
  }

  const screen = select('[data-screen]');
  if (screen) {
    const slides = [['hero.jpg', 'Панорамное остекление'], ['bereg.jpg', 'Фасад и терраса'],
      ['woodshop.jpg', 'Детали производства'], ['quiet-harbor-plan.jpg', 'Планировка дома']];
    const image = screen.querySelector('img');
    const play = select('[data-play]');
    let index = 0;
    let timer;
    function show(offset) {
      index = (index + offset + slides.length) % slides.length;
      const [filename, title] = slides[index];
      image.src = `assets/${filename}`;
      image.alt = title;
      image.classList.toggle('screen-plan', filename === 'quiet-harbor-plan.jpg');
      select('[data-caption]').textContent = `0${index + 1} / 0${slides.length} · ${title}`;
    }
    play.addEventListener('click', () => {
      if (timer) {
        clearInterval(timer);
        timer = undefined;
      } else {
        show(1);
        timer = setInterval(() => show(1), 3000);
      }
      play.textContent = timer ? 'Ⅱ' : '▶';
      play.setAttribute('aria-label', timer ? 'Приостановить слайд-шоу' : 'Запустить слайд-шоу');
    });
    for (const control of all('[data-slide]')) {
      control.addEventListener('click', () => show(Number(control.dataset.slide)));
    }
  }
})();
