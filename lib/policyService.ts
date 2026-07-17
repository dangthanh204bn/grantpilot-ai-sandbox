export type Citation = {
  document: string;
  clause: string;
  status: string;
  source: string;
};

export type Policy = {
  id: string;
  title: string;
  program: string;
  scope: string;
  status: string;
  source: string;
  summary: string;
  benefits: string[];
  eligibility: {
    requires_sme: boolean;
    requires_startup_innovation: boolean;
    industries: string[];
    provinces: string[];
  };
  citations: Citation[];
  checklist: string[];
};

export type CompanyProfile = {
  id?: string;
  name: string;
  tax_code: string;
  province: string;
  industry: string;
  business_line: string;
  employees: number;
  revenue_bil: number;
  capital_bil: number;
  startup_innovation: boolean;
  stage?: string;
  founded_year?: number;
  representative?: string;
  email?: string;
  phone?: string;
  synthetic?: boolean;
};

export type PolicyWatchItem = {
  date: string;
  title: string;
  impact: string;
  status: string;
  source: string;
};

export type Recommendation = Policy & {
  matchScore: number;
  eligible: boolean;
  reasons: string[];
  cautions: string[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

async function loadJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Không thể tải dữ liệu: ${path}`);
  }
  return response.json() as Promise<T>;
}

export function loadPolicies() {
  return loadJson<Policy[]>("/data/policies.json");
}

export function loadProfiles() {
  return loadJson<CompanyProfile[]>("/data/sample_profiles.json");
}

export function loadPolicyWatch() {
  return loadJson<PolicyWatchItem[]>("/data/policy_watch.json");
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .trim()
    .toLowerCase();
}

function localRecommendations(
  profile: CompanyProfile,
  policies: Policy[],
): Recommendation[] {
  const profileIndustry = normalize(profile.industry);
  const profileProvince = normalize(profile.province);

  return policies
    .map((policy) => {
      const reasons: string[] = [];
      const cautions: string[] = [];
      let score = 0;

      const industryMatch = policy.eligibility.industries.some((industry) => {
        const candidate = normalize(industry);
        return (
          candidate === profileIndustry ||
          candidate.includes(profileIndustry) ||
          profileIndustry.includes(candidate)
        );
      });

      if (industryMatch) {
        score += 50;
        reasons.push(`Phù hợp lĩnh vực ${profile.industry}`);
      } else {
        cautions.push("Lĩnh vực cần được đối chiếu thêm");
      }

      const provinceMatch = policy.eligibility.provinces.some((province) => {
        const candidate = normalize(province);
        return candidate === "tat ca" || candidate === profileProvince;
      });

      if (provinceMatch) {
        score += 30;
        reasons.push(
          policy.scope === "Toàn quốc"
            ? "Áp dụng trên toàn quốc"
            : `Có phạm vi tại ${profile.province}`,
        );
      } else {
        cautions.push(`Chưa xác nhận phạm vi áp dụng tại ${profile.province}`);
      }

      const startupRequired =
        policy.eligibility.requires_startup_innovation;
      const eligible = !startupRequired || profile.startup_innovation;

      if (eligible) {
        score += 20;
        reasons.push(
          startupRequired
            ? "Đáp ứng tiêu chí startup đổi mới sáng tạo"
            : "Không bắt buộc chứng nhận startup đổi mới sáng tạo",
        );
      } else {
        cautions.push("Chính sách yêu cầu startup đổi mới sáng tạo");
        score = Math.min(score, 50);
      }

      if (policy.eligibility.requires_sme) {
        cautions.push("Cần xác minh tiêu chí doanh nghiệp nhỏ và vừa");
      }

      return {
        ...policy,
        matchScore: Math.min(score, 100),
        eligible,
        reasons,
        cautions,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore || a.title.localeCompare(b.title));
}

export async function recommendPolicies(
  profile: CompanyProfile,
  policies: Policy[],
) {
  if (!API_URL) {
    return localRecommendations(profile, policies);
  }

  const response = await fetch(`${API_URL}/api/recommend`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(profile),
  });

  if (!response.ok) {
    throw new Error("Dịch vụ phân tích đang tạm thời không khả dụng.");
  }

  const payload = (await response.json()) as {
    policies: Recommendation[];
  };
  return payload.policies;
}
