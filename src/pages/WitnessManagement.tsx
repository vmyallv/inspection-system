import { useState, useEffect } from 'react';
import { loadDb } from '../mockDb';
import type { Subject } from '../mockDb';
import {
  UserCheck,
  Plus,
  Search,
  Paperclip,
  Download,
  Trash2,
  X,
  Edit3,
  FileText,
} from 'lucide-react';

interface WitnessAttachment {
  id: string;
  name: string;
  size: string;
  dataUrl?: string;
}

interface WitnessRecord {
  id: string;
  title: string;
  date: string;
  officer: string;
  status: '예정' | '진행 중' | '완료';
  result: string;
  attachments: WitnessAttachment[];
  createdAt: string;
}

const STORAGE_KEY = 'inspection_witness_records_v1';

const INITIAL_RECORDS: WitnessRecord[] = [
  {
    id: 'wit-1',
    title: '2026년 4분기 군수 물품 검수 현장 입회',
    date: '2026-12-10',
    officer: '김감찰 주무관 (감찰담당관실)',
    status: '완료',
    result: '검수 절차 및 수량 대조 결과 특이사항 없음. 검수 확인서 서명 완료.',
    attachments: [{ id: 'att-1', name: '군수물품_검수입회_확인서.pdf', size: '640KB' }],
    createdAt: '2026-12-08',
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export default function WitnessManagement() {
  const [records, setRecords] = useState<WitnessRecord[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // 등록 / 수정 모달 상태
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [officer, setOfficer] = useState('');
  const [showOrgPicker, setShowOrgPicker] = useState(false);
  const [status, setStatus] = useState<'예정' | '진행 중' | '완료'>('예정');
  const [result, setResult] = useState('');
  const [attachments, setAttachments] = useState<WitnessAttachment[]>([]);

  useEffect(() => {
    const db = loadDb();
    setSubjects(db.subjects);

    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setRecords(JSON.parse(saved));
        return;
      } catch {
        // 초기값 사용
      }
    }
    setRecords(INITIAL_RECORDS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_RECORDS));
  }, []);

  const saveRecords = (next: WitnessRecord[]) => {
    setRecords(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setDate(new Date().toISOString().split('T')[0]);
    setOfficer('');
    setShowOrgPicker(false);
    setStatus('예정');
    setResult('');
    setAttachments([]);
    setIsModalOpen(true);
  };

  const openEditModal = (rec: WitnessRecord) => {
    setEditingId(rec.id);
    setTitle(rec.title);
    setDate(rec.date);
    setOfficer(rec.officer);
    setShowOrgPicker(false);
    setStatus(rec.status);
    setResult(rec.result);
    setAttachments(rec.attachments || []);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments(prev => [
          ...prev,
          {
            id: `watt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            size: formatFileSize(file.size),
            dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !officer.trim()) {
      alert('입회 제목과 입회관을 모두 입력해주세요.');
      return;
    }

    if (editingId) {
      const updated = records.map(r =>
        r.id === editingId
          ? {
              ...r,
              title: title.trim(),
              date,
              officer: officer.trim(),
              status,
              result: result.trim(),
              attachments,
            }
          : r
      );
      saveRecords(updated);
    } else {
      const newRec: WitnessRecord = {
        id: `wit-${Date.now()}`,
        title: title.trim(),
        date,
        officer: officer.trim(),
        status,
        result: result.trim(),
        attachments,
        createdAt: new Date().toISOString().split('T')[0],
      };
      saveRecords([newRec, ...records]);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (rec: WitnessRecord) => {
    if (!confirm(`'${rec.title}' 입회 기록을 삭제하시겠습니까?`)) return;
    saveRecords(records.filter(r => r.id !== rec.id));
  };

  const triggerDownload = (att: WitnessAttachment) => {
    const link = document.createElement('a');
    if (att.dataUrl) {
      link.href = att.dataUrl;
    } else {
      const blob = new Blob([`[${att.name}] 입회 관련 첨부 자료`], { type: 'text/plain;charset=utf-8' });
      link.href = URL.createObjectURL(blob);
    }
    link.download = att.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filtered = records.filter(r => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      r.officer.toLowerCase().includes(q) ||
      r.result.toLowerCase().includes(q) ||
      r.status.toLowerCase().includes(q)
    );
  });

  return (
    <div className="animate-fade-in">
      {/* 상단 헤더 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <UserCheck size={26} color="var(--primary)" />
            입회 관리
          </h1>
          <p className="page-description" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
            주요 계약·검수·심사 현장 입회 일정을 등록하고 입회관 지정, 관련 자료 첨부 및 입회 결과를 관리합니다.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => (isModalOpen ? setIsModalOpen(false) : openCreateModal())}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          {isModalOpen ? <X size={18} /> : <Plus size={18} />} {isModalOpen ? '입력창 닫기' : '신규 입회 등록'}
        </button>
      </div>

      {/* 입회 등록 / 결과 입력 인라인 카드 폼 */}
      {isModalOpen && (
        <form
          onSubmit={handleSave}
          className="card"
          style={{
            marginBottom: '1.5rem',
            padding: '1.5rem',
            border: '1px solid rgba(59, 130, 246, 0.35)',
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', paddingBottom: '0.75rem', borderBottom: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <UserCheck size={18} />
              {editingId ? '입회 정보 수정 및 결과 입력' : '신규 입회 등록'}
            </h3>
            <button type="button" onClick={() => setIsModalOpen(false)} style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* 1행: 입회 제목 + 입회 일자 + 진행 상태 */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 0.8fr', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  입회 제목 *
                </label>
                <input
                  type="text"
                  placeholder="예: 2026년 하반기 주요 계약 입찰 현장 입회"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  입회 일자 *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  style={{ width: '100%', padding: '0.58rem 0.8rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  진행 상태
                </label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as any)}
                  style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem', background: '#ffffff' }}
                >
                  <option value="예정">예정</option>
                  <option value="진행 중">진행 중</option>
                  <option value="완료">완료</option>
                </select>
              </div>
            </div>

            {/* 2행: 입회관 지정 + 관련 자료 첨부 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', alignItems: 'start' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', margin: 0 }}>
                    입회관 지정 *
                  </label>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => setShowOrgPicker(!showOrgPicker)}
                    style={{ padding: '0.18rem 0.55rem', fontSize: '0.75rem' }}
                  >
                    {showOrgPicker ? '조직도 닫기' : '조직도에서 선택'}
                  </button>
                </div>

                {showOrgPicker && (
                  <div style={{
                    maxHeight: '150px',
                    overflowY: 'auto',
                    border: '1px solid #cbd5e1',
                    borderRadius: '0.5rem',
                    background: '#f8fafc',
                    padding: '0.45rem',
                    marginBottom: '0.5rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                  }}>
                    {subjects.map(sub => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => {
                          setOfficer(`${sub.name} ${sub.rank} (${sub.affiliation})`);
                          setShowOrgPicker(false);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '0.4rem 0.6rem',
                          borderRadius: '0.35rem',
                          border: '1px solid #e2e8f0',
                          background: '#ffffff',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          color: '#0f172a',
                          display: 'flex',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span><strong>{sub.name}</strong> ({sub.rank})</span>
                        <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{sub.affiliation}</span>
                      </button>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  placeholder="입회관 성명 및 직급 입력 (또는 조직도에서 선택)"
                  value={officer}
                  onChange={e => setOfficer(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ background: '#f8fafc', border: '1px dashed #93c5fd', borderRadius: '0.5rem', padding: '0.75rem 0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', margin: 0, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Paperclip size={14} color="var(--primary)" /> 관련 자료 첨부 (다중 선택 가능)
                  </label>
                  <input
                    type="file"
                    id="witness-file-input"
                    multiple
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => document.getElementById('witness-file-input')?.click()}
                    style={{ padding: '0.28rem 0.65rem', fontSize: '0.78rem', background: '#ffffff' }}
                  >
                    파일 선택...
                  </button>
                </div>

                {attachments.length === 0 ? (
                  <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                    입회 계획서, 검수 조서, 현장 사진 등 관련 자료를 첨부하세요.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.35rem' }}>
                    {attachments.map(att => (
                      <div key={att.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0.6rem', background: '#ffffff', borderRadius: '0.35rem', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <FileText size={13} color="var(--primary)" />
                          {att.name} <span style={{ color: '#64748b', fontSize: '0.75rem' }}>({att.size})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setAttachments(prev => prev.filter(item => item.id !== att.id))}
                          style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 3행: 입회 결과 입력 */}
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                입회 결과 입력
              </label>
              <textarea
                rows={4}
                placeholder="입회 실시 결과, 특이사항, 시정 권고 및 확인 내용 등을 상세히 입력하세요."
                value={result}
                onChange={e => setResult(e.target.value)}
                style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '0.5rem', border: '1px solid #cbd5e1', fontSize: '0.9rem', resize: 'vertical', lineHeight: 1.5 }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
              <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>
                취소
              </button>
              <button type="submit" className="btn btn-primary">
                {editingId ? '저장하기' : '등록하기'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* 검색 바 */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '0.9rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={18}
              color="#64748b"
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="입회 제목, 입회관, 입회 결과로 검색..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.6rem 0.9rem 0.6rem 2.5rem',
                borderRadius: '0.5rem',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                outline: 'none',
              }}
            />
          </div>
          <span style={{ fontSize: '0.85rem', color: '#475569', whiteSpace: 'nowrap' }}>
            총 <strong>{filtered.length}</strong>건
          </span>
        </div>
      </div>

      {/* 입회 목록 표 */}
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
              <th style={{ padding: '0.8rem 0.65rem', textAlign: 'center', width: '50px', whiteSpace: 'nowrap' }}>번호</th>
              <th style={{ padding: '0.8rem 0.75rem', whiteSpace: 'nowrap' }}>입회 제목</th>
              <th style={{ padding: '0.8rem 0.75rem', width: '110px', whiteSpace: 'nowrap' }}>입회 일자</th>
              <th style={{ padding: '0.8rem 0.75rem', width: '170px', whiteSpace: 'nowrap' }}>입회관</th>
              <th style={{ padding: '0.8rem 0.75rem', width: '85px', textAlign: 'center', whiteSpace: 'nowrap' }}>상태</th>
              <th style={{ padding: '0.8rem 0.75rem', whiteSpace: 'nowrap' }}>입회 결과</th>
              <th style={{ padding: '0.8rem 0.75rem', width: '160px', whiteSpace: 'nowrap' }}>관련 자료</th>
              <th style={{ padding: '0.8rem 0.65rem', width: '110px', textAlign: 'center', whiteSpace: 'nowrap' }}>관리</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                  등록된 입회 내역이 없습니다.
                </td>
              </tr>
            ) : (
              filtered.map((rec, idx) => (
                <tr
                  key={rec.id}
                  style={{ borderBottom: '1px solid #e2e8f0' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '0.8rem 0.65rem', textAlign: 'center', color: '#64748b' }}>
                    {filtered.length - idx}
                  </td>
                  <td style={{ padding: '0.8rem 0.75rem', fontWeight: 600, color: '#0f172a' }}>
                    {rec.title}
                  </td>
                  <td style={{ padding: '0.8rem 0.75rem', color: '#475569', whiteSpace: 'nowrap' }}>
                    {rec.date}
                  </td>
                  <td style={{ padding: '0.8rem 0.75rem', color: '#1e293b', whiteSpace: 'nowrap' }}>
                    {rec.officer}
                  </td>
                  <td style={{ padding: '0.8rem 0.75rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <span style={{
                      padding: '0.2rem 0.55rem',
                      borderRadius: '999px',
                      fontSize: '0.75rem',
                      fontWeight: 'bold',
                      background: rec.status === '완료' ? '#ecfdf5' : rec.status === '진행 중' ? '#eff6ff' : '#fef3c7',
                      color: rec.status === '완료' ? '#059669' : rec.status === '진행 중' ? '#2563eb' : '#b45309',
                    }}>
                      {rec.status}
                    </span>
                  </td>
                  <td style={{ padding: '0.8rem 0.75rem', color: '#334155', maxWidth: '240px' }} title={rec.result}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {rec.result || <span style={{ color: '#94a3b8' }}>미입력</span>}
                    </div>
                  </td>
                  <td style={{ padding: '0.8rem 0.75rem' }}>
                    {rec.attachments && rec.attachments.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        {rec.attachments.map(att => (
                          <button
                            key={att.id}
                            type="button"
                            className="btn btn-outline"
                            onClick={() => triggerDownload(att)}
                            style={{
                              padding: '0.18rem 0.45rem',
                              fontSize: '0.74rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem',
                              color: 'var(--primary)',
                              borderColor: '#bfdbfe',
                              maxWidth: '155px',
                            }}
                            title={`${att.name} (${att.size})`}
                          >
                            <Download size={11} style={{ flexShrink: 0 }} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.name}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>-</span>
                    )}
                  </td>
                  <td style={{ padding: '0.8rem 0.5rem', textAlign: 'center', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => openEditModal(rec)}
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}
                      >
                        <Edit3 size={12} /> 결과/수정
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => handleDelete(rec)}
                        style={{ padding: '0.25rem 0.4rem', color: 'var(--danger)', borderColor: 'rgba(220, 38, 38, 0.35)', display: 'inline-flex', alignItems: 'center' }}
                        title="삭제"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
