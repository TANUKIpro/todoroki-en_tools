/**
 * エクスポート管理モジュール
 * CSV形式でのデータエクスポートを担当
 */
const ExportManager = {
    /**
     * CSVファイルとしてエクスポート
     * Excelのピボットテーブルに適した形式で出力
     */
    exportToCSV() {
        const data = DataManager.data;
        const allCrops = DataManager.getAllCrops();
        
        // CSVヘッダーの作成
        let csv = this.createCSVHeader(allCrops);
        
        // 各月のデータを追加
        for (let month = 1; month <= 12; month++) {
            csv += this.createMonthData(data.year, month, allCrops);
        }
        
        // ダウンロード処理
        this.downloadCSV(csv, `farm_sales_${data.year}.csv`);
    },

    /**
     * CSVヘッダーを作成
     * @param {Array<string>} crops - 作物名の配列
     * @returns {string} CSVヘッダー文字列
     */
    createCSVHeader(crops) {
        let header = 'Year,Month,Day,Date';
        crops.forEach(crop => {
            header += ',' + this.escapeCSV(crop);
        });
        header += ',Total\n';
        return header;
    },

    /**
     * 月のデータをCSV形式で作成
     * @param {number} year - 年
     * @param {number} month - 月
     * @param {Array<string>} allCrops - 全作物リスト
     * @returns {string} CSV形式の月データ
     */
    createMonthData(year, month, allCrops) {
        const daysInMonth = new Date(year, month, 0).getDate();
        const monthSales = DataManager.getMonthSales(month);
        let monthCSV = '';
        
        for (let day = 1; day <= daysInMonth; day++) {
            const sales = monthSales[day];
            if (sales && Object.keys(sales).length > 0) {
                const date = this.formatDate(year, month, day);
                let row = `${year},${month},${day},${date}`;
                
                let total = 0;
                allCrops.forEach(crop => {
                    const value = sales[crop] || 0;
                    row += ',' + value;
                    total += value;
                });
                row += ',' + total;
                monthCSV += row + '\n';
            }
        }
        
        return monthCSV;
    },

    /**
     * 日付を整形
     * @param {number} year - 年
     * @param {number} month - 月
     * @param {number} day - 日
     * @returns {string} YYYY/MM/DD形式の日付
     */
    formatDate(year, month, day) {
        const m = String(month).padStart(2, '0');
        const d = String(day).padStart(2, '0');
        return `${year}/${m}/${d}`;
    },

    /**
     * CSV用に文字列をエスケープ
     * @param {string} str - エスケープする文字列
     * @returns {string} エスケープ済み文字列
     */
    escapeCSV(str) {
        if (typeof str !== 'string') {
            return str;
        }
        // カンマ、改行、ダブルクォートが含まれる場合はダブルクォートで囲む
        if (str.indexOf(',') !== -1 || str.indexOf('\n') !== -1 || str.indexOf('"') !== -1) {
            // ダブルクォートはエスケープ
            return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
    },

    /**
     * CSVをダウンロード
     * @param {string} csv - CSV文字列
     * @param {string} filename - ファイル名
     */
    downloadCSV(csv, filename) {
        // BOM付きUTF-8でエンコード（Excelで文字化けしないように）
        const bom = '\uFEFF';
        const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        
        // URLをクリーンアップ
        URL.revokeObjectURL(url);
    },

    /**
     * 月別集計をエクスポート
     */
    exportMonthlySummary() {
        const data = DataManager.data;
        const allCrops = DataManager.getAllCrops();
        
        // CSVヘッダー
        let csv = 'Year,Month';
        allCrops.forEach(crop => {
            csv += ',' + this.escapeCSV(crop);
        });
        csv += ',Total\n';
        
        // 各月の集計
        for (let month = 1; month <= 12; month++) {
            const monthSales = DataManager.getMonthSales(month);
            let row = `${data.year},${month}`;
            let monthTotal = 0;
            
            // 作物ごとの月間売上を集計
            const cropTotals = {};
            allCrops.forEach(crop => cropTotals[crop] = 0);
            
            Object.values(monthSales).forEach(daySales => {
                Object.entries(daySales).forEach(([crop, amount]) => {
                    if (cropTotals[crop] !== undefined) {
                        cropTotals[crop] += amount;
                    }
                });
            });
            
            allCrops.forEach(crop => {
                const total = cropTotals[crop] || 0;
                row += ',' + total;
                monthTotal += total;
            });
            
            row += ',' + monthTotal;
            csv += row + '\n';
        }
        
        this.downloadCSV(csv, `farm_sales_summary_${data.year}.csv`);
    },

    /**
     * データ統計を取得
     * @returns {Object} 統計情報
     */
    getStatistics() {
        const data = DataManager.data;
        const stats = {
            year: data.year,
            totalSales: 0,
            monthlyAverage: 0,
            bestMonth: null,
            bestMonthSales: 0,
            cropSales: {}
        };
        
        const allCrops = DataManager.getAllCrops();
        allCrops.forEach(crop => stats.cropSales[crop] = 0);
        
        // 月ごとの売上を集計
        for (let month = 1; month <= 12; month++) {
            const monthSales = DataManager.getMonthSales(month);
            let monthTotal = 0;
            
            Object.values(monthSales).forEach(daySales => {
                Object.entries(daySales).forEach(([crop, amount]) => {
                    monthTotal += amount;
                    stats.totalSales += amount;
                    if (stats.cropSales[crop] !== undefined) {
                        stats.cropSales[crop] += amount;
                    }
                });
            });
            
            if (monthTotal > stats.bestMonthSales) {
                stats.bestMonth = month;
                stats.bestMonthSales = monthTotal;
            }
        }
        
        stats.monthlyAverage = Math.round(stats.totalSales / 12);
        
        return stats;
    }
};