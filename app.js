// ===== Мок-данные, как будто пришли с сервера =====

const RAW_METRICS = [
  {
    id: 'revenue',
    name: 'Выручка, руб',
    current: 500521,
    previous: 480521,
    weekday: 4805121,
    series: [80000, 230000, 320000, 370000, 310000, 290000, 350000]
  },
  {
    id: 'cash',
    name: 'Наличные',
    current: 300000,
    previous: 300000,
    weekday: 300000,
    series: [30000, 90000, 120000, 160000, 170000, 140000, 150000]
  },
  {
    id: 'cashless',
    name: 'Безналичный расчет',
    current: 100000,
    previous: 100000,
    weekday: 100000,
    series: [20000, 40000, 60000, 80000, 90000, 95000, 100000]
  },
  {
    id: 'cards',
    name: 'Кредитные карты',
    current: 100521,
    previous: 100521,
    weekday: 100521,
    series: [10000, 30000, 45000, 60000, 65000, 70000, 70521]
  },
  {
    id: 'avg_check',
    name: 'Средний чек, руб',
    current: 1300,
    previous: 900,
    weekday: 900,
    series: [600, 950, 1100, 1200, 1250, 1180, 1300]
  },
  {
    id: 'avg_guest',
    name: 'Средний гость, руб',
    current: 1200,
    previous: 800,
    weekday: 800,
    series: [500, 700, 900, 1000, 1100, 1150, 1200]
  },
  {
    id: 'void_after',
    name: 'Удаления из чека (после оплаты), руб',
    current: 1000,
    previous: 1100,
    weekday: 900,
    series: [1500, 1300, 1200, 1100, 1000, 950, 900]
  },
  {
    id: 'void_before',
    name: 'Удаления из чека (до оплаты), руб',
    current: 1300,
    previous: 1300,
    weekday: 900,
    series: [1500, 1400, 1350, 1300, 1250, 1200, 1150]
  },
  {
    id: 'checks',
    name: 'Количество чеков',
    current: 34,
    previous: 36,
    weekday: 34,
    series: [20, 26, 30, 34, 32, 28, 34]
  },
  {
    id: 'guests',
    name: 'Количество гостей',
    current: 34,
    previous: 36,
    weekday: 32,
    series: [18, 24, 28, 32, 30, 27, 32]
  }
];

const CHART_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

let metrics = [];
let selectedMetricId = null;
let chartInstance = null;

// ===== «API»-слой: имитация запроса =====

function calculateDiffPercent(current, previous) {
  if (!previous) return 0;
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * В реальном проекте здесь будет fetch('/api/dashboard').
 * Сейчас — мок с небольшой задержкой.
 */
function fetchDashboardData() {
  return new Promise((resolve) => {
    setTimeout(() => {
      const metrics = RAW_METRICS.map((item) => ({
        ...item,
        diffPercent: calculateDiffPercent(item.current, item.previous)
      }));
      resolve({ metrics });
    }, 400);
  });
}

// ===== Утилиты =====

function formatNumber(value) {
  return value.toLocaleString('ru-RU');
}

// создаём TR из template
function buildRow(metric, { isSummary = false } = {}) {
  const template = document.getElementById('metric-row-template');
  const row = template.content.firstElementChild.cloneNode(true);
  row.dataset.id = metric.id;

  if (isSummary) {
    row.classList.add('metrics-row--summary');
  }

  const nameCell = row.querySelector('.metrics-row__name');
  const currentCell = row.querySelector('.metrics-row__current');
  const previousCell = row.querySelector('.metrics-row__previous');
  const previousValueSpan = row.querySelector('.metrics-row__previous-value');
  const diffSpan = row.querySelector('.metrics-row__diff');
  const weekdayCell = row.querySelector('.metrics-row__weekday');

  nameCell.textContent = metric.name;
  currentCell.textContent = formatNumber(metric.current);
  previousValueSpan.textContent = formatNumber(metric.previous);
  weekdayCell.textContent = formatNumber(metric.weekday);

  const diff = metric.diffPercent;
  applyDiffStyles(previousCell, diffSpan, diff, isSummary);

  row.addEventListener('click', () => {
    selectMetric(metric.id);
  });

  return row;
}

function applyDiffStyles(previousCell, diffEl, diff, isSummary) {
  // Строка выручки — стили в основном в CSS, здесь только текст
  if (isSummary) {
    diffEl.textContent = `${diff}%`;
    return;
  }

  if (diff > 0) {
    diffEl.textContent = `${diff}%`;
    diffEl.classList.add('cell-positive-text');
    previousCell.classList.add('cell-positive-bg');
  } else if (diff < 0) {
    diffEl.textContent = `${diff}%`;
    diffEl.classList.add('cell-negative-text');
    previousCell.classList.add('cell-negative-bg');
  } else {
    diffEl.textContent = '0%';
    diffEl.classList.add('cell-neutral-text');
  }
}

// ===== Выбор строки =====

function selectMetric(id) {
  selectedMetricId = id;
  const metric = metrics.find((item) => item.id === id);
  if (!metric) return;

  updateSelectedRow();
  renderChart(metric);
}

function updateSelectedRow() {
  document
    .querySelectorAll('.metrics-row--selected')
    .forEach((row) => row.classList.remove('metrics-row--selected'));

  const currentRow = document.querySelector(
    `.metrics-row[data-id="${selectedMetricId}"]`
  );
  if (currentRow) {
    currentRow.classList.add('metrics-row--selected');
  }
}

// ===== График =====

function renderChart(metric) {
  const canvas = document.getElementById('metricChart');
  const ctx = canvas.getContext('2d');

  if (chartInstance) {
    chartInstance.destroy();
  }

  chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: CHART_LABELS,
      datasets: [
        {
          label: metric.name,
          data: metric.series,
          tension: 0.3,
          borderWidth: 2,
          borderColor: '#199d5b',
          pointRadius: 4,
          pointHoverRadius: 5,
          pointBackgroundColor: '#199d5b',
          pointBorderColor: '#199d5b',
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          displayColors: false,
          callbacks: {
            label: function (context) {
              const value = context.parsed.y;
              return formatNumber(value);
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            display: false,
            drawBorder: true
          },
          ticks: {
            font: { size: 11 }
          }
        },
        y: {
          grid: {
            display: false, // убираем серые линии
            drawBorder: true
          },
          ticks: {
            display: false // убираем цифры
          }
        }
      }
    }
  });

  const titleEl = document.getElementById('chartTitle');
  titleEl.textContent = metric.name;
}

// ===== Инициализация =====

async function init() {
  const summaryContainer = document.getElementById('summaryRow');
  const bodyContainer = document.getElementById('metricsBody');
  const loadingEl = document.getElementById('loadingState');
  const errorEl = document.getElementById('errorState');

  const summarySection = document.getElementById('summarySection');
  const chartSection = document.getElementById('chartSection');
  const tableSection = document.getElementById('tableSection');

  try {
    loadingEl.hidden = false;

    const response = await fetchDashboardData();
    metrics = response.metrics;

    loadingEl.hidden = true;
    summarySection.hidden = false;
    chartSection.hidden = false;
    tableSection.hidden = false;

    const [summaryMetric, ...otherMetrics] = metrics;

    if (summaryMetric) {
      summaryContainer.appendChild(
        buildRow(summaryMetric, { isSummary: true })
      );
    }

    otherMetrics.forEach((metric) => {
      bodyContainer.appendChild(buildRow(metric));
    });

    if (summaryMetric) {
      selectMetric(summaryMetric.id); // по умолчанию показываем выручку
    }
  } catch (error) {
    console.error(error);
    loadingEl.hidden = true;
    errorEl.hidden = false;
  }
}

document.addEventListener('DOMContentLoaded', init);
