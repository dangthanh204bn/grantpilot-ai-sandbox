"use client";

import { ChangeEvent, DragEvent, useEffect, useMemo, useState } from "react";
import {
  CompanyProfile,
  loadPolicies,
  loadPolicyWatch,
  loadProfiles,
  Policy,
  PolicyWatchItem,
  Recommendation,
  recommendPolicies,
} from "../lib/policyService";
import { parseProfileFile } from "../lib/profileParser";

type View = "overview" | "search" | "updates";

const emptyProfile: CompanyProfile = {
  name: "",
  tax_code: "",
  province: "Hà Nội",
  industry: "Phần mềm / AI",
  business_line: "",
  employees: 0,
  revenue_bil: 0,
  capital_bil: 0,
  startup_innovation: false,
  synthetic: true,
};

const navItems: { id: View; label: string; hint: string }[] = [
  { id: "overview", label: "Tổng quan", hint: "01" },
  { id: "search", label: "Tìm chính sách", hint: "02" },
  { id: "updates", label: "Theo dõi cập nhật", hint: "03" },
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function statusClass(status: string) {
  const value = status.toLowerCase();
  if (value.includes("cần xác minh")) return "warning";
  if (value.includes("seed")) return "neutral";
  return "success";
}

function ScoreRing({ score }: { score: number }) {
  return (
    <div
      className="score-ring"
      style={{ "--score": `${score * 3.6}deg` } as React.CSSProperties}
      aria-label={`${score}% phù hợp`}
    >
      <span>{score}</span>
      <small>%</small>
    </div>
  );
}

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [profiles, setProfiles] = useState<CompanyProfile[]>([]);
  const [watchItems, setWatchItems] = useState<PolicyWatchItem[]>([]);
  const [profile, setProfile] = useState<CompanyProfile>(emptyProfile);
  const [results, setResults] = useState<Recommendation[]>([]);
  const [selectedPolicy, setSelectedPolicy] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([loadPolicies(), loadProfiles(), loadPolicyWatch()])
      .then(([policyData, profileData, watchData]) => {
        if (!active) return;
        setPolicies(policyData);
        setProfiles(profileData.map((item) => ({ ...item, synthetic: true })));
        setWatchItems(watchData);
        if (profileData[0]) {
          setProfile({ ...profileData[0], synthetic: true });
        }
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedPolicy) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedPolicy(null);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [selectedPolicy]);

  const verifiedPolicyCount = useMemo(
    () => policies.filter((policy) => policy.status === "Còn hiệu lực").length,
    [policies],
  );

  function changeField(field: keyof CompanyProfile, value: string | number | boolean) {
    setProfile((current) => ({ ...current, [field]: value }));
    setMessage("");
  }

  function chooseProfile(candidate: CompanyProfile) {
    setProfile({ ...candidate, synthetic: true });
    setResults([]);
    setMessage(`Đã chọn hồ sơ mẫu ${candidate.name}.`);
    setError("");
  }

  async function handleFile(file?: File) {
    if (!file) return;
    setError("");
    setMessage("");
    try {
      const parsed = await parseProfileFile(file);
      const existing = profiles.find(
        (candidate) => candidate.tax_code === parsed.tax_code,
      );
      setProfile({ ...(existing ?? emptyProfile), ...parsed, synthetic: true });
      setResults([]);
      setMessage(
        existing
          ? `Đã nhận diện và điền hồ sơ ${existing.name}.`
          : "Đã đọc hồ sơ. Bạn có thể kiểm tra và bổ sung thông tin.",
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể đọc tệp.");
    }
  }

  async function analyze() {
    if (!profile.name || !profile.tax_code || !profile.business_line) {
      setError("Vui lòng hoàn thiện tên doanh nghiệp, mã số thuế và ngành nghề.");
      return;
    }
    setError("");
    setMessage("");
    setAnalyzing(true);
    try {
      const recommendations = await recommendPolicies(profile, policies);
      await new Promise((resolve) => setTimeout(resolve, 650));
      setResults(recommendations);
      setMessage(`Đã đối chiếu ${policies.length} chính sách cho hồ sơ này.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Phân tích thất bại.");
    } finally {
      setAnalyzing(false);
    }
  }

  function navigate(next: View) {
    setView(next);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Điều hướng chính">
        <button className="brand" onClick={() => navigate("overview")}>
          <span className="brand-mark">G</span>
          <span>
            <strong>GrantPilot AI</strong>
            <small>Policy &amp; Grant Navigator</small>
          </span>
        </button>

        <div className="sidebar-label">Không gian làm việc</div>
        <nav>
          {navItems.map((item) => (
            <button
              key={item.id}
              className={view === item.id ? "nav-item active" : "nav-item"}
              onClick={() => navigate(item.id)}
              aria-current={view === item.id ? "page" : undefined}
            >
              <span>{item.hint}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-card">
          <span className="status-dot" />
          <div>
            <strong>Dữ liệu demo an toàn</strong>
            <p>Hồ sơ được xử lý ngay trên thiết bị.</p>
          </div>
        </div>
        <div className="sidebar-footer">Vietnam AI Innovation Challenge 2026</div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div>
            <span className="eyebrow">GRANTPILOT WORKSPACE</span>
            <h1>{navItems.find((item) => item.id === view)?.label}</h1>
          </div>
          <div className="topbar-actions">
            <div className="data-health">
              <span /> {policies.length || "—"} chính sách đã kết nối
            </div>
            <div className="avatar" aria-label="Hồ sơ người dùng">GP</div>
          </div>
        </header>

        {error && <div className="notice error-notice">{error}</div>}
        {message && <div className="notice success-notice">{message}</div>}

        {loading ? (
          <div className="loading-state" role="status">
            <div className="loading-orbit" />
            <h2>Đang chuẩn bị không gian phân tích</h2>
            <p>GrantPilot đang kết nối dữ liệu chính sách mẫu.</p>
          </div>
        ) : (
          <>
            {view === "overview" && (
              <section className="view-stack">
                <div className="hero-card">
                  <div className="hero-copy">
                    <span className="hero-kicker">POLICY INTELLIGENCE FOR BUSINESS</span>
                    <h2>
                      Tìm đúng chính sách.
                      <br />
                      <em>Chuẩn bị đúng hồ sơ.</em>
                    </h2>
                    <p>
                      GrantPilot AI giúp doanh nghiệp đối chiếu nhu cầu với chính sách,
                      giải thích điều kiện và tạo checklist hành động có nguồn dẫn.
                    </p>
                    <div className="hero-actions">
                      <button className="primary-button" onClick={() => navigate("search")}>
                        Bắt đầu phân tích <span>→</span>
                      </button>
                      <button className="secondary-button" onClick={() => navigate("updates")}>
                        Xem cập nhật mới
                      </button>
                    </div>
                  </div>
                  <div className="hero-visual" aria-hidden="true">
                    <div className="visual-glow" />
                    <div className="document-card card-back">
                      <span>POLICY</span>
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="document-card card-front">
                      <div className="document-check">✓</div>
                      <strong>Hồ sơ phù hợp</strong>
                      <span>Đã đối chiếu điều kiện</span>
                      <div className="match-bar"><b /></div>
                      <small>92% tương thích</small>
                    </div>
                    <div className="route-line" />
                  </div>
                </div>

                <div className="metrics-grid">
                  <article className="metric-card">
                    <span className="metric-index">01</span>
                    <strong>{policies.length}</strong>
                    <p>Chính sách mẫu</p>
                    <small>Từ {new Set(policies.map((item) => item.source)).size} nguồn</small>
                  </article>
                  <article className="metric-card">
                    <span className="metric-index">02</span>
                    <strong>{verifiedPolicyCount}</strong>
                    <p>Đang còn hiệu lực</p>
                    <small>Có citation và nguồn gốc</small>
                  </article>
                  <article className="metric-card accent-metric">
                    <span className="metric-index">03</span>
                    <strong>{profiles.length}</strong>
                    <p>Hồ sơ doanh nghiệp mẫu</p>
                    <small>Sẵn sàng cho luồng demo</small>
                  </article>
                </div>

                <div className="overview-grid">
                  <section className="panel-card quick-start">
                    <div className="section-heading">
                      <div>
                        <span className="eyebrow">BẮT ĐẦU NHANH</span>
                        <h3>Chọn một hồ sơ mẫu</h3>
                      </div>
                      <button className="text-button" onClick={() => navigate("search")}>Mở biểu mẫu →</button>
                    </div>
                    <div className="profile-list">
                      {profiles.map((candidate, index) => (
                        <button
                          key={candidate.tax_code}
                          onClick={() => {
                            chooseProfile(candidate);
                            navigate("search");
                          }}
                        >
                          <span className="company-avatar">{index === 0 ? "N" : "A"}</span>
                          <span>
                            <strong>{candidate.name}</strong>
                            <small>{candidate.industry} · {candidate.province}</small>
                          </span>
                          <b>→</b>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="panel-card watch-preview">
                    <div className="section-heading">
                      <div>
                        <span className="eyebrow">POLICY WATCH</span>
                        <h3>Cập nhật gần đây</h3>
                      </div>
                    </div>
                    {watchItems.slice(0, 3).map((item) => (
                      <div className="watch-row" key={`${item.date}-${item.title}`}>
                        <span className={`status-marker ${statusClass(item.status)}`} />
                        <div>
                          <strong>{item.title}</strong>
                          <small>{formatDate(item.date)} · {item.status}</small>
                        </div>
                      </div>
                    ))}
                  </section>
                </div>
              </section>
            )}

            {view === "search" && (
              <section className="search-layout">
                <div className="profile-column">
                  <section className="panel-card upload-panel">
                    <div className="section-heading compact">
                      <div>
                        <span className="eyebrow">BƯỚC 01</span>
                        <h3>Nhập hồ sơ doanh nghiệp</h3>
                      </div>
                      <span className="privacy-badge">Xử lý cục bộ</span>
                    </div>

                    <label
                      className={dragActive ? "dropzone active" : "dropzone"}
                      onDragEnter={(event: DragEvent) => {
                        event.preventDefault();
                        setDragActive(true);
                      }}
                      onDragOver={(event: DragEvent) => event.preventDefault()}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(event: DragEvent) => {
                        event.preventDefault();
                        setDragActive(false);
                        handleFile(event.dataTransfer.files[0]);
                      }}
                    >
                      <input
                        type="file"
                        accept=".txt,text/plain"
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          handleFile(event.target.files?.[0])
                        }
                      />
                      <span className="upload-icon">⇧</span>
                      <strong>Thả hồ sơ TXT vào đây</strong>
                      <p>hoặc bấm để chọn tệp · tối đa 1 MB</p>
                    </label>

                    <div className="sample-divider"><span>hoặc dùng hồ sơ mẫu</span></div>
                    <div className="sample-buttons">
                      {profiles.map((candidate, index) => (
                        <button
                          key={candidate.tax_code}
                          className={profile.tax_code === candidate.tax_code ? "selected" : ""}
                          onClick={() => chooseProfile(candidate)}
                        >
                          <span>{index === 0 ? "N" : "A"}</span>
                          <div>
                            <strong>{index === 0 ? "NovaMind AI" : "Cơ khí An Phát"}</strong>
                            <small>{candidate.province}</small>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="panel-card form-panel">
                    <div className="section-heading compact">
                      <div>
                        <span className="eyebrow">BƯỚC 02</span>
                        <h3>Kiểm tra thông tin</h3>
                      </div>
                      <span className="demo-badge">Dữ liệu tổng hợp</span>
                    </div>

                    <div className="form-grid">
                      <label className="wide-field">
                        Tên doanh nghiệp
                        <input value={profile.name} onChange={(e) => changeField("name", e.target.value)} />
                      </label>
                      <label>
                        Mã số thuế
                        <input value={profile.tax_code} onChange={(e) => changeField("tax_code", e.target.value)} />
                      </label>
                      <label>
                        Địa phương
                        <select value={profile.province} onChange={(e) => changeField("province", e.target.value)}>
                          <option>Hà Nội</option>
                          <option>Bình Dương</option>
                          <option>TP. Hồ Chí Minh</option>
                          <option>Đà Nẵng</option>
                        </select>
                      </label>
                      <label>
                        Lĩnh vực
                        <select value={profile.industry} onChange={(e) => changeField("industry", e.target.value)}>
                          <option>Phần mềm / AI</option>
                          <option>Sản xuất</option>
                          <option>Công nghệ cao</option>
                          <option>Dịch vụ đổi mới sáng tạo</option>
                        </select>
                      </label>
                      <label className="wide-field">
                        Ngành nghề
                        <textarea value={profile.business_line} onChange={(e) => changeField("business_line", e.target.value)} rows={3} />
                      </label>
                      <label>
                        Lao động
                        <input type="number" min="0" value={profile.employees} onChange={(e) => changeField("employees", Number(e.target.value))} />
                      </label>
                      <label>
                        Doanh thu (tỷ VNĐ)
                        <input type="number" min="0" value={profile.revenue_bil} onChange={(e) => changeField("revenue_bil", Number(e.target.value))} />
                      </label>
                      <label>
                        Vốn (tỷ VNĐ)
                        <input type="number" min="0" value={profile.capital_bil} onChange={(e) => changeField("capital_bil", Number(e.target.value))} />
                      </label>
                      <label className="toggle-field">
                        <span>
                          <strong>Startup đổi mới sáng tạo</strong>
                          <small>Dùng để đối chiếu điều kiện chương trình</small>
                        </span>
                        <input type="checkbox" checked={profile.startup_innovation} onChange={(e) => changeField("startup_innovation", e.target.checked)} />
                      </label>
                    </div>

                    <button className="analyze-button" onClick={analyze} disabled={analyzing || !policies.length}>
                      {analyzing ? <><span className="button-spinner" /> Đang đối chiếu chính sách...</> : <>Phân tích và tìm chính sách <span>→</span></>}
                    </button>
                  </section>
                </div>

                <div className="result-column">
                  <section className="result-header">
                    <div>
                      <span className="eyebrow">BƯỚC 03</span>
                      <h2>Kết quả đề xuất</h2>
                    </div>
                    {results.length > 0 && <span>{results.length} chính sách</span>}
                  </section>

                  {results.length === 0 ? (
                    <div className="empty-results">
                      <div className="compass-shape"><span>✦</span></div>
                      <h3>Sẵn sàng tìm lộ trình phù hợp</h3>
                      <p>Hoàn thiện hồ sơ bên trái và bắt đầu phân tích. Kết quả sẽ được xếp hạng theo mức độ phù hợp.</p>
                      <div className="empty-steps">
                        <span>01 · Đối chiếu lĩnh vực</span>
                        <span>02 · Kiểm tra phạm vi</span>
                        <span>03 · Xác định điều kiện</span>
                      </div>
                    </div>
                  ) : (
                    <div className="results-list">
                      {results.map((policy, index) => (
                        <article className="policy-card" key={policy.id}>
                          <div className="policy-rank">{String(index + 1).padStart(2, "0")}</div>
                          <ScoreRing score={policy.matchScore} />
                          <div className="policy-body">
                            <div className="policy-meta">
                              <span>{policy.program}</span>
                              <span className={`badge ${policy.eligible ? "success" : "warning"}`}>
                                {policy.eligible ? "Có tiềm năng" : "Cần bổ sung điều kiện"}
                              </span>
                            </div>
                            <h3>{policy.title}</h3>
                            <p>{policy.summary}</p>
                            <div className="reason-row">
                              {policy.reasons.slice(0, 2).map((reason) => <span key={reason}>✓ {reason}</span>)}
                            </div>
                            <div className="policy-footer">
                              <span>{policy.scope}</span>
                              <span>{policy.citations.length} nguồn dẫn</span>
                              <span>{policy.checklist.length} mục hồ sơ</span>
                              <button onClick={() => setSelectedPolicy(policy)}>Xem chi tiết →</button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {view === "updates" && (
              <section className="view-stack">
                <div className="updates-hero">
                  <div>
                    <span className="eyebrow">POLICY WATCH</span>
                    <h2>Theo dõi thay đổi,<br /><em>chủ động chuẩn bị.</em></h2>
                    <p>Các tín hiệu chính sách dưới đây là dữ liệu demo và luôn cần được xác minh tại nguồn chính thức.</p>
                  </div>
                  <div className="update-counter">
                    <strong>{watchItems.length}</strong>
                    <span>tín hiệu đang theo dõi</span>
                  </div>
                </div>

                <section className="panel-card timeline-panel">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">DÒNG THỜI GIAN</span>
                      <h3>Cập nhật chính sách gần đây</h3>
                    </div>
                    <span className="privacy-badge">Cập nhật 17/07/2026</span>
                  </div>
                  <div className="timeline">
                    {watchItems.map((item) => (
                      <article key={`${item.date}-${item.title}`}>
                        <div className="timeline-date">
                          <strong>{item.date.slice(8, 10)}</strong>
                          <span>THÁNG {item.date.slice(5, 7)}</span>
                        </div>
                        <div className={`timeline-dot ${statusClass(item.status)}`} />
                        <div className="timeline-content">
                          <div>
                            <span className={`badge ${statusClass(item.status)}`}>{item.status}</span>
                            <small>{formatDate(item.date)}</small>
                          </div>
                          <h3>{item.title}</h3>
                          <p>{item.impact}</p>
                          <a href={item.source} target="_blank" rel="noopener noreferrer">Kiểm tra nguồn chính thức →</a>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              </section>
            )}
          </>
        )}
      </main>

      {selectedPolicy && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.currentTarget === event.target) setSelectedPolicy(null);
        }}>
          <section className="policy-modal" role="dialog" aria-modal="true" aria-labelledby="policy-title">
            <button className="modal-close" onClick={() => setSelectedPolicy(null)} aria-label="Đóng chi tiết">×</button>
            <div className="modal-topline">
              <ScoreRing score={selectedPolicy.matchScore} />
              <div>
                <span className="eyebrow">{selectedPolicy.program}</span>
                <h2 id="policy-title">{selectedPolicy.title}</h2>
                <div className="modal-badges">
                  <span className={`badge ${selectedPolicy.eligible ? "success" : "warning"}`}>
                    {selectedPolicy.eligible ? "Có tiềm năng" : "Cần bổ sung điều kiện"}
                  </span>
                  <span className="badge neutral">{selectedPolicy.scope}</span>
                  <span className="badge neutral">{selectedPolicy.status}</span>
                </div>
              </div>
            </div>

            <p className="modal-summary">{selectedPolicy.summary}</p>

            <div className="modal-grid">
              <div>
                <h3>Lý do phù hợp</h3>
                <ul className="check-list positive">
                  {selectedPolicy.reasons.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div>
                <h3>Điểm cần xác minh</h3>
                <ul className="check-list caution">
                  {(selectedPolicy.cautions.length ? selectedPolicy.cautions : ["Không có cảnh báo bổ sung trong dữ liệu demo."]).map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            </div>

            <div className="detail-section">
              <h3>Lợi ích có thể nhận</h3>
              <div className="benefit-grid">
                {selectedPolicy.benefits.map((item, index) => (
                  <div key={item}><span>{String(index + 1).padStart(2, "0")}</span><p>{item}</p></div>
                ))}
              </div>
            </div>

            <div className="detail-section">
              <h3>Checklist hồ sơ</h3>
              <ol className="document-list">
                {selectedPolicy.checklist.map((item) => <li key={item}><span>□</span>{item}</li>)}
              </ol>
            </div>

            <div className="detail-section citation-section">
              <h3>Nguồn pháp lý</h3>
              {selectedPolicy.citations.map((citation) => (
                <a href={citation.source} target="_blank" rel="noopener noreferrer" key={`${citation.document}-${citation.clause}`}>
                  <span className="source-icon">§</span>
                  <span><strong>{citation.document}</strong><small>{citation.clause} · {citation.status}</small></span>
                  <b>↗</b>
                </a>
              ))}
            </div>

            <div className="legal-note">
              <strong>Lưu ý:</strong> Kết quả được tạo từ tập dữ liệu demo, không thay thế tư vấn pháp lý. Vui lòng kiểm tra văn bản gốc trước khi chuẩn bị hồ sơ thật.
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
