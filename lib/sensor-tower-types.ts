export interface STSalesRow {
  date:      string; // YYYY-MM-DD
  downloads: number;
  revenue:   number; // USD
}

export interface STAppData {
  id:      string;
  name:    string;
  ios:     STSalesRow[];
  android: STSalesRow[];
}

export interface STData {
  mainGame:    STAppData;
  competitors: STAppData[];
  fetchedAt:   string;
  cached:      boolean;
}
