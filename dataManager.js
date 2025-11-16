/**
 * データ管理モジュール
 * 農業売上データの保存・読込・管理を担当
 */
const DataManager = {
    // データ構造
    data: {
        year: new Date().getFullYear(),
        months: {}
    },

    /**
     * 指定年度でデータを初期化
     * @param {number} year - 年度
     */
    initialize(year) {
        this.data.year = year;
        // 12ヶ月分のデータ構造を初期化
        for (let i = 1; i <= 12; i++) {
            if (!this.data.months[i]) {
                this.data.months[i] = {
                    crops: [],
                    sales: {}
                };
            }
        }
    },

    /**
     * 年度を設定
     * @param {number} year - 年度
     */
    setYear(year) {
        this.data.year = year;
        this.initialize(year);
    },

    /**
     * 指定月の作物リストを設定
     * @param {number} month - 月
     * @param {Array<string>} crops - 作物名の配列
     */
    setCrops(month, crops) {
        if (!this.data.months[month]) {
            this.data.months[month] = { crops: [], sales: {} };
        }
        this.data.months[month].crops = crops;
    },

    /**
     * 指定月の作物リストを取得
     * @param {number} month - 月
     * @returns {Array<string>} 作物名の配列
     */
    getCrops(month) {
        return this.data.months[month]?.crops || [];
    },

    /**
     * 売上データを設定
     * @param {number} month - 月
     * @param {number} day - 日
     * @param {Object} salesData - 作物名をキー、金額を値とするオブジェクト
     */
    setSales(month, day, salesData) {
        if (!this.data.months[month]) {
            this.data.months[month] = { crops: [], sales: {} };
        }
        if (!this.data.months[month].sales[day]) {
            this.data.months[month].sales[day] = {};
        }
        
        // 売上データを更新（0円の場合は削除）
        Object.keys(salesData).forEach(crop => {
            if (salesData[crop] && salesData[crop] > 0) {
                this.data.months[month].sales[day][crop] = salesData[crop];
            } else {
                delete this.data.months[month].sales[day][crop];
            }
        });
        
        // 売上データが空の場合は日付データを削除
        if (Object.keys(this.data.months[month].sales[day]).length === 0) {
            delete this.data.months[month].sales[day];
        }
    },

    /**
     * 指定日の売上データを取得
     * @param {number} month - 月
     * @param {number} day - 日
     * @returns {Object} 売上データ
     */
    getSales(month, day) {
        return this.data.months[month]?.sales[day] || {};
    },

    /**
     * 指定月の全売上データを取得
     * @param {number} month - 月
     * @returns {Object} 月の全売上データ
     */
    getMonthSales(month) {
        return this.data.months[month]?.sales || {};
    },

    /**
     * データをJSONファイルとして保存
     */
    saveToFile() {
        const dataStr = JSON.stringify(this.data, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `farm_sales_${this.data.year}.json`;
        a.click();
        URL.revokeObjectURL(url);
    },

    /**
     * JSONファイルからデータを読み込み
     * @param {File} file - 読み込むファイル
     * @returns {Promise} 読み込み結果
     */
    loadFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const loadedData = JSON.parse(e.target.result);
                    // データ構造の検証
                    if (loadedData.year && loadedData.months) {
                        this.data = loadedData;
                        resolve(this.data);
                    } else {
                        reject(new Error('Invalid data format'));
                    }
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = () => reject(new Error('File read error'));
            reader.readAsText(file);
        });
    },

    /**
     * 全月から重複なしの作物リストを取得
     * @returns {Array<string>} 作物名の配列（ソート済み）
     */
    getAllCrops() {
        const cropSet = new Set();
        Object.values(this.data.months).forEach(month => {
            month.crops.forEach(crop => cropSet.add(crop));
        });
        return Array.from(cropSet).sort();
    },

    /**
     * データ検証
     * @returns {boolean} データが有効かどうか
     */
    validateData() {
        if (!this.data || !this.data.year || !this.data.months) {
            return false;
        }
        
        // 各月のデータ構造を検証
        for (let i = 1; i <= 12; i++) {
            const month = this.data.months[i];
            if (month && (!Array.isArray(month.crops) || typeof month.sales !== 'object')) {
                return false;
            }
        }
        
        return true;
    }
};