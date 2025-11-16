/**
 * カレンダー表示モジュール
 * カレンダーの描画と操作を担当
 */
const Calendar = {
    currentMonth: new Date().getMonth() + 1,
    currentYear: new Date().getFullYear(),

    /**
     * カレンダーを初期化
     */
    initialize() {
        this.render();
    },

    /**
     * 月を設定
     * @param {number} month - 月（1-12）
     */
    setMonth(month) {
        this.currentMonth = month;
        this.render();
    },

    /**
     * 年を設定
     * @param {number} year - 年
     */
    setYear(year) {
        this.currentYear = year;
        this.render();
    },

    /**
     * カレンダーを描画
     */
    render() {
        const container = document.getElementById('calendar-container');
        const monthNames = ['', '1月', '2月', '3月', '4月', '5月', '6月', 
                          '7月', '8月', '9月', '10月', '11月', '12月'];
        
        // 現在の年月を表示
        document.getElementById('current-month').textContent = 
            `${this.currentYear}年 ${monthNames[this.currentMonth]}`;
        
        // 月の最初の曜日と日数を取得
        const firstDay = new Date(this.currentYear, this.currentMonth - 1, 1).getDay();
        const daysInMonth = new Date(this.currentYear, this.currentMonth, 0).getDate();
        
        let html = '<div class="calendar-grid">';
        
        // 曜日ヘッダー
        const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
        weekdays.forEach(day => {
            html += `<div class="calendar-header">${day}</div>`;
        });
        
        // 月初めの空白セル
        for (let i = 0; i < firstDay; i++) {
            html += '<div class="calendar-cell other-month"></div>';
        }
        
        // 日付セル
        const monthSales = DataManager.getMonthSales(this.currentMonth);
        
        for (let day = 1; day <= daysInMonth; day++) {
            const sales = monthSales[day] || {};
            const hasSales = Object.keys(sales).length > 0;
            const totalSales = Object.values(sales).reduce((sum, val) => sum + val, 0);
            
            html += `<div class="calendar-cell ${hasSales ? 'has-sales' : ''}" data-day="${day}">
                <div class="calendar-day">${day}</div>`;
            
            if (hasSales) {
                html += `<div class="calendar-sales">¥${totalSales.toLocaleString()}</div>`;
            }
            
            html += '</div>';
        }
        
        html += '</div>';
        container.innerHTML = html;
        
        // 日付セルにイベントリスナーを追加
        this.attachCellListeners();
    },

    /**
     * 日付セルにクリックイベントを追加
     */
    attachCellListeners() {
        const container = document.getElementById('calendar-container');
        container.querySelectorAll('.calendar-cell[data-day]').forEach(cell => {
            cell.addEventListener('click', (e) => {
                const day = e.currentTarget.dataset.day;
                this.openSalesModal(day);
            });
        });
    },

    /**
     * 売上入力モーダルを開く
     * @param {string} day - 日
     */
    openSalesModal(day) {
        const modal = document.getElementById('sales-modal');
        const title = document.getElementById('sales-date-title');
        const inputList = document.getElementById('sales-input-list');
        
        // モーダルタイトルを設定
        title.textContent = `${this.currentYear}年${this.currentMonth}月${day}日 - 売上入力`;
        
        // 作物リストと既存の売上データを取得
        const crops = DataManager.getCrops(this.currentMonth);
        const sales = DataManager.getSales(this.currentMonth, day);
        
        if (crops.length === 0) {
            inputList.innerHTML = '<p>先に作物を設定してください。</p>';
        } else {
            let html = '';
            crops.forEach(crop => {
                const value = sales[crop] || '';
                html += `
                    <div class="sales-input-item">
                        <label>${crop}</label>
                        <input type="number" data-crop="${crop}" value="${value}" 
                               placeholder="0" min="0" step="100">
                    </div>
                `;
            });
            inputList.innerHTML = html;
            
            // 最初の入力フィールドにフォーカス
            setTimeout(() => {
                const firstInput = inputList.querySelector('input');
                if (firstInput) {
                    firstInput.focus();
                }
            }, 100);
        }
        
        modal.classList.add('active');
        modal.dataset.day = day;
    },

    /**
     * 前月へ移動
     */
    prevMonth() {
        this.currentMonth--;
        if (this.currentMonth < 1) {
            this.currentMonth = 12;
            this.currentYear--;
            document.getElementById('year').value = this.currentYear;
            DataManager.setYear(this.currentYear);
        }
        this.render();
    },

    /**
     * 次月へ移動
     */
    nextMonth() {
        this.currentMonth++;
        if (this.currentMonth > 12) {
            this.currentMonth = 1;
            this.currentYear++;
            document.getElementById('year').value = this.currentYear;
            DataManager.setYear(this.currentYear);
        }
        this.render();
    },

    /**
     * 指定した年月へジャンプ
     * @param {number} year - 年
     * @param {number} month - 月
     */
    jumpTo(year, month) {
        this.currentYear = year;
        this.currentMonth = month;
        this.render();
    }
};