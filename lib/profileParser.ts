import type { CompanyProfile } from "./policyService";

const MAX_FILE_SIZE = 1024 * 1024;

const fieldMap: Record<string, keyof CompanyProfile> = {
  "ten doanh nghiep": "name",
  "ma so thue": "tax_code",
  tinh: "province",
  "linh vuc": "industry",
  "nganh nghe": "business_line",
  "lao dong": "employees",
  "doanh thu": "revenue_bil",
  von: "capital_bil",
  "startup doi moi sang tao": "startup_innovation",
};

const displayValueMap: Record<string, string> = {
  "ha noi": "Hà Nội",
  "binh duong": "Bình Dương",
  "phan mem / ai": "Phần mềm / AI",
  "san xuat": "Sản xuất",
};

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim()
    .toLowerCase();
}

function toDisplayValue(value: string) {
  return displayValueMap[normalize(value)] ?? value.trim();
}

export async function parseProfileFile(file: File) {
  if (!file.name.toLowerCase().endsWith(".txt")) {
    throw new Error("Vui lòng chọn tệp TXT.");
  }
  if (file.size > MAX_FILE_SIZE) {
    throw new Error("Tệp vượt quá giới hạn 1 MB.");
  }

  const text = await file.text();
  const parsed: Partial<CompanyProfile> = {};

  for (const line of text.split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator < 0) continue;

    const rawKey = normalize(line.slice(0, separator));
    const rawValue = line.slice(separator + 1).trim();
    const key = fieldMap[rawKey];
    if (!key || !rawValue) continue;

    if (key === "employees" || key === "revenue_bil" || key === "capital_bil") {
      parsed[key] = Number(rawValue) || 0;
    } else if (key === "startup_innovation") {
      parsed[key] = ["co", "yes", "true", "1"].includes(normalize(rawValue));
    } else {
      (parsed as Record<string, unknown>)[key] = toDisplayValue(rawValue);
    }
  }

  if (!parsed.name || !parsed.tax_code) {
    throw new Error("Không tìm thấy tên doanh nghiệp hoặc mã số thuế trong tệp.");
  }

  return parsed;
}
