const { ipcRenderer } = require('electron');

const WORK_TIME = 25 * 60;
const BREAK_TIME = 5 * 60;

let currentMode = 'work';
let timeLeft = WORK_TIME;
let isRunning = false;
let timerInterval = null;

const timeDisplay = document.getElementById('time');
const statusDisplay = document.getElementById('status');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const modeBtns = document.querySelectorAll('.mode-btn');
const todayCountDisplay = document.getElementById('todayCount');
const totalCountDisplay = document.getElementById('totalCount');

let stats = loadStats();
updateStatsDisplay();

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    if (isRunning) return;

    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    currentMode = btn.dataset.mode;
    resetTimer();
  });
});

startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);

function startTimer() {
  isRunning = true;
  startBtn.disabled = true;
  pauseBtn.disabled = false;
  statusDisplay.textContent = currentMode === 'work' ? '专注中...' : '休息中...';

  timerInterval = setInterval(() => {
    timeLeft--;
    updateDisplay();

    if (timeLeft <= 0) {
      completeTimer();
    }
  }, 1000);
}

function pauseTimer() {
  isRunning = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  statusDisplay.textContent = '已暂停';
  clearInterval(timerInterval);
}

function resetTimer() {
  isRunning = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  clearInterval(timerInterval);

  timeLeft = currentMode === 'work' ? WORK_TIME : BREAK_TIME;
  statusDisplay.textContent = '准备开始';
  updateDisplay();
}

function completeTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;

  if (currentMode === 'work') {
    stats.today++;
    stats.total++;
    saveStats();
    updateStatsDisplay();

    ipcRenderer.send('show-notification', {
      title: '番茄钟完成！',
      body: '恭喜完成一个番茄钟，休息一下吧！'
    });

    statusDisplay.textContent = '工作完成！';
  } else {
    ipcRenderer.send('show-notification', {
      title: '休息结束！',
      body: '准备好开始下一个番茄钟了吗？'
    });

    statusDisplay.textContent = '休息结束！';
  }

  playSound();
}

function updateDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function playSound() {
  const audio = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTYIGGS57OihUBELTKXh8bllHAU2jdXvzn0pBSh+zPDajzsKElyx6OyrWBUIQ5zd8sFuJAUuhM/z24k2CBhku+zooVARC0yl4fG5ZRwFNo3V7859KQUofszw2o87ChJcsejtq1gVCEOc3fLBbiQFLoTP89uJNggYZLvs6KFQEQtMpeHxuWUcBTaN1e/OfSkFKH7M8NqPOwsSXLHo7atYFQhDnN3ywW4kBS6Ez/PbiTYIGGS77OihUBELTKXh8bllHAU2jdXvzn0pBSh+zPDajzsKElyx6O2rWBUIQ5zd8sFuJAUuhM/z24k2CBhku+zooVARC0yl4fG5ZRwFNo3V7859KQUofszw2o87ChJcsejtq1gVCEOc3fLBbiQFLoTP89uJNggYZLvs6KFQEQtMpeHxuWUcBTaN1e/OfSkFKH7M8NqPOwsSXLHo7atYFQhDnN3ywW4kBS6Ez/PbiTYIGGS77OihUBELTKXh8bllHAU2jdXvzn0pBSh+zPDajzsKElyx6O2rWBUIQ5zd8sFuJAUuhM/z24k2CBhku+zooVARC0yl4fG5ZRwFNo3V7859KQUofszw2o87ChJcsejtq1gVCEOc3fLBbiQFLoTP89uJNggYZLvs6KFQEQtMpeHxuWUcBTaN1e/OfSkFKH7M8NqPOwsSXLHo7atYFQhDnN3ywW4kBS6Ez/PbiTYIGGS77OihUBELTKXh8bllHAU2jdXvzn0pBSh+zPDajzsKElyx6O2rWBUIQ5zd8sFuJAUuhM/z24k2CBhku+zooVARC0yl4fG5ZRwFNo3V7859KQUofszw2o87ChJcsejtq1gVCEOc3fLBbiQFLoTP89uJNggYZLvs6KFQEQtMpeHxuWUcBTaN1e/OfSkFKH7M8NqPOwsSXLHo7atYFQhDnN3ywW4kBS6Ez/PbiTYIGGS77OihUBELTKXh8bllHAU2jdXvzn0pBSh+zPDajzsKElyx6O2rWBUIQ5zd8sFuJAUuhM/z24k2CBhku+zooVARC0yl4fG5ZRwFNo3V7859KQUofszw2o87ChJcsejtq1gVCEOc3fLBbiQFLoTP89uJNggYZLvs6KFQEQtMpeHxuWUcBTaN1e/OfSkFKH7M8NqPOwsSXLHo7atYFQ==');
  audio.play().catch(() => {});
}

function loadStats() {
  const saved = localStorage.getItem('pomodoroStats');
  if (saved) {
    const data = JSON.parse(saved);
    const today = new Date().toDateString();
    if (data.date === today) {
      return data;
    }
  }
  return {
    date: new Date().toDateString(),
    today: 0,
    total: parseInt(localStorage.getItem('totalPomodoros') || '0')
  };
}

function saveStats() {
  localStorage.setItem('pomodoroStats', JSON.stringify(stats));
  localStorage.setItem('totalPomodoros', stats.total.toString());
}

function updateStatsDisplay() {
  todayCountDisplay.textContent = stats.today;
  totalCountDisplay.textContent = stats.total;
}

updateDisplay();
