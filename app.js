/**
 * メインアプリケーション
 * 各モジュールの統合とイベント処理を担当
 */
document.addEventListener('DOMContentLoaded', () => {
    // アプリケーションの初期化
    initializeApp();
    
    // イベントリスナーの設定
    setupEventListeners();
});

/**
 * アプリケーションの初期化
 */
function initializeApp() {
    const yearInput = document.getElementById('year');
    const currentYear = new Date().getFullYear();
    yearInput.value = currentYear;
    
    // データマネージャーとカレンダーの初期化
    DataManager.initialize(currentYear);
    Calendar.initialize();
}

/**
 * イベントリスナーの設定
 */
function setupEventListeners() {
    // 年度変更
    document.getElementById('year').addEventListener('change', handleYearChange);
    
    // 月の移動
    document.getElementById('btn-prev-month').addEventListener('click', () => {
        Calendar.prevMonth();
    });
    
    document.getElementById('btn-next-month').addEventListener('click', () => {
        Calendar.nextMonth();
    });
    
    // 作物設定
    document.getElementById('btn-set-crops').addEventListener('click', openCropModal);
    document.getElementById('btn-add-crop').addEventListener('click', addCrop);
    document.getElementById('new-crop').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addCrop();
        }
    });
    
    // 売上保存
    document.getElementById('btn-save-sales').addEventListener('click', saveSales);
    
    // ファイル操作
    document.getElementById('btn-save').addEventListener('click', saveData);
    document.getElementById('btn-load').addEventListener('click', loadData);
    document.getElementById('file-input').addEventListener('change', handleFileLoad);
    
    // CSV出力
    document.getElementById('btn-export').addEventListener('click', exportCSV);
    
    // モーダル操作
    setupModalListeners();
    
    // キーボードショートカット
    setupKeyboardShortcuts();
}

/**
 * 年度変更ハンドラ
 */
function handleYearChange(e) {
    const year = parseInt(e.target.value);
    if (year >= 2000 && year <= 2100) {
        DataManager.setYear(year);
        Calendar.setYear(year);
        Calendar.render();
    }
}

/**
 * 作物設定モーダルを開く
 */
function openCropModal() {
    const modal = document.getElementById('crop-modal');
    const cropList = document.getElementById('crop-list');
    const crops = DataManager.getCrops(Calendar.currentMonth);
    
    let html = '';
    if (crops.length === 0) {
        html = '<p>作物が登録されていません。</p>';
    } else {
        crops.forEach((crop, index) => {
            html += `
                <div class="crop-item">
                    <span>${crop}</span>
                    <button onclick="removeCrop(${index})">削除</button>
                </div>
            `;
        });
    }
    
    cropList.innerHTML = html;
    modal.classList.add('active');
    
    // 入力フィールドにフォーカス
    setTimeout(() => {
        document.getElementById('new-crop').focus();
    }, 100);
}

/**
 * 作物を追加
 */
function addCrop() {
    const input = document.getElementById('new-crop');
    const cropName = input.value.trim();
    
    if (cropName) {
        const crops = DataManager.getCrops(Calendar.currentMonth);
        
        // 重複チェック
        if (!crops.includes(cropName)) {
            crops.push(cropName);
            crops.sort(); // アルファベット順にソート
            DataManager.setCrops(Calendar.currentMonth, crops);
            input.value = '';
            openCropModal(); // リストを更新
            showNotification(`${cropName}を追加しました`);
        } else {
            showNotification(`${cropName}は既に登録されています`, 'warning');
        }
    }
}

/**
 * 作物を削除（グローバル関数として定義）
 */
window.removeCrop = function(index) {
    const crops = DataManager.getCrops(Calendar.currentMonth);
    const removedCrop = crops[index];
    
    if (confirm(`${removedCrop}を削除してもよろしいですか？`)) {
        crops.splice(index, 1);
        DataManager.setCrops(Calendar.currentMonth, crops);
        openCropModal(); // リストを更新
        Calendar.render(); // カレンダーを再描画
        showNotification(`${removedCrop}を削除しました`);
    }
};

/**
 * 売上データを保存
 */
function saveSales() {
    const modal = document.getElementById('sales-modal');
    const day = modal.dataset.day;
    const inputs = modal.querySelectorAll('input[data-crop]');
    const salesData = {};
    
    inputs.forEach(input => {
        const crop = input.dataset.crop;
        const value = parseInt(input.value) || 0;
        if (value > 0) {
            salesData[crop] = value;
        }
    });
    
    DataManager.setSales(Calendar.currentMonth, day, salesData);
    Calendar.render();
    modal.classList.remove('active');
    
    const total = Object.values(salesData).reduce((sum, val) => sum + val, 0);
    if (total > 0) {
        showNotification(`売上を保存しました（合計: ¥${total.toLocaleString()}）`);
    }
}

/**
 * データを保存
 */
function saveData() {
    if (DataManager.validateData()) {
        DataManager.saveToFile();
        showNotification('データを保存しました');
    } else {
        showNotification('データの保存に失敗しました', 'error');
    }
}

/**
 * データを読み込み
 */
function loadData() {
    document.getElementById('file-input').click();
}

/**
 * ファイル読み込みハンドラ
 */
async function handleFileLoad(e) {
    const file = e.target.files[0];
    if (file) {
        try {
            await DataManager.loadFromFile(file);
            const yearInput = document.getElementById('year');
            yearInput.value = DataManager.data.year;
            Calendar.setYear(DataManager.data.year);
            Calendar.setMonth(1);
            Calendar.render();
            showNotification('データを読み込みました');
        } catch (error) {
            console.error(error);
            showNotification('データの読み込みに失敗しました', 'error');
        }
        e.target.value = ''; // ファイル入力をリセット
    }
}

/**
 * CSV出力
 */
function exportCSV() {
    const stats = ExportManager.getStatistics();
    if (stats.totalSales === 0) {
        if (!confirm('売上データがありません。空のCSVを出力しますか？')) {
            return;
        }
    }
    ExportManager.exportToCSV();
    showNotification('CSVファイルを出力しました');
}

/**
 * モーダル関連のイベントリスナー設定
 */
function setupModalListeners() {
    // 閉じるボタン
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.target.closest('.modal').classList.remove('active');
        });
    });
    
    // モーダル外クリック
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

/**
 * キーボードショートカットの設定
 */
function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl + S: データ保存
        if (e.ctrlKey && e.key === 's') {
            e.preventDefault();
            saveData();
        }
        
        // Ctrl + O: データ読み込み
        if (e.ctrlKey && e.key === 'o') {
            e.preventDefault();
            loadData();
        }
        
        // Ctrl + E: CSV出力
        if (e.ctrlKey && e.key === 'e') {
            e.preventDefault();
            exportCSV();
        }
        
        // ESC: モーダルを閉じる
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal.active').forEach(modal => {
                modal.classList.remove('active');
            });
        }
    });
}

/**
 * 通知を表示
 * @param {string} message - メッセージ
 * @param {string} type - 通知タイプ（success, warning, error）
 */
function showNotification(message, type = 'success') {
    // 既存の通知を削除
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // 通知要素を作成
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 20px;
        background: ${type === 'error' ? '#ff0000' : type === 'warning' ? '#666' : '#000'};
        color: #fff;
        border: 1px solid #000;
        z-index: 2000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // 3秒後に削除
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// アニメーション用のスタイルを追加
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);