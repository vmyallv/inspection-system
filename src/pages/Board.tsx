import { useState, useEffect } from 'react';
import {
  MessageSquare,
  Plus,
  Search,
  Paperclip,
  Trash2,
  X,
  FileText,
  Download,
  Eye,
} from 'lucide-react';

interface BoardAttachment {
  name: string;
  size: string;
}

interface BoardPost {
  id: string;
  title: string;
  author: string;
  content: string;
  createdAt: string;
  views: number;
  attachments: BoardAttachment[];
}

const STORAGE_KEY = 'inspection_board_posts_v1';

const INITIAL_POSTS: BoardPost[] = [
  {
    id: 'post-1',
    title: '2026년 하반기 감찰·감사 업무 지침 및 서식 안내',
    author: '최고관리자(감찰관)',
    content:
      '각 부서 감찰 및 감사 담당관께서는 하반기 직무감찰 및 종합감사 일정에 맞추어 붙임의 표준 서식을 활용하여 주시기 바랍니다.\n\n문의사항은 감찰정보시스템 운영팀으로 연락 바랍니다.',
    createdAt: '2026-11-25 09:30',
    views: 42,
    attachments: [
      { name: '2026년_하반기_감찰감사_표준서식.hwp', size: '1.2MB' },
      { name: '처분심의_기준표.pdf', size: '840KB' },
    ],
  },
  {
    id: 'post-2',
    title: '보안 규정 준수 및 자료 업로드 유의사항 공지',
    author: '보안담당관',
    content:
      '게시판 및 감찰조사 진행관리 화면에 첨부파일 업로드 시 대외비 이상 문서는 반드시 비식별화 및 암호화 처리 후 등록하시기 바랍니다.',
    createdAt: '2026-11-28 14:15',
    views: 19,
    attachments: [{ name: '자료보안_체크리스트.pdf', size: '512KB' }],
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export default function Board() {
  const [posts, setPosts] = useState<BoardPost[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPost, setSelectedPost] = useState<BoardPost | null>(null);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);

  // 글쓰기 폼 상태
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('최고관리자(감찰관)');
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<BoardAttachment[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setPosts(JSON.parse(saved));
        return;
      } catch {
        // 무시하고 초기 데이터 사용
      }
    }
    setPosts(INITIAL_POSTS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_POSTS));
  }, []);

  const savePosts = (nextPosts: BoardPost[]) => {
    setPosts(nextPosts);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPosts));
  };

  const handleOpenPost = (post: BoardPost) => {
    const updated = posts.map(p => (p.id === post.id ? { ...p, views: p.views + 1 } : p));
    savePosts(updated);
    setSelectedPost({ ...post, views: post.views + 1 });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const added: BoardAttachment[] = Array.from(e.target.files).map(file => ({
      name: file.name,
      size: formatFileSize(file.size),
    }));
    setAttachments(prev => [...prev, ...added]);
    e.target.value = '';
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert('제목과 내용을 모두 입력해주세요.');
      return;
    }

    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newPost: BoardPost = {
      id: `post-${Date.now()}`,
      title: title.trim(),
      author: author.trim() || '최고관리자(감찰관)',
      content: content.trim(),
      createdAt: formattedDate,
      views: 0,
      attachments,
    };

    savePosts([newPost, ...posts]);
    setTitle('');
    setContent('');
    setAttachments([]);
    setIsWriteModalOpen(false);
  };

  const handleDeletePost = (id: string) => {
    if (!confirm('해당 게시글을 삭제하시겠습니까?')) return;
    const next = posts.filter(p => p.id !== id);
    savePosts(next);
    if (selectedPost?.id === id) {
      setSelectedPost(null);
    }
  };

  const filteredPosts = posts.filter(
    p =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      {/* 상단 헤더 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <MessageSquare size={26} color="var(--primary)" />
            게시판
          </h1>
          <p className="page-description" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
            감찰·감사 공지사항, 업무 자료 공유 및 파일 첨부 게시판입니다.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setIsWriteModalOpen(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
        >
          <Plus size={18} /> 글쓰기
        </button>
      </div>

      {/* 검색 바 */}
      <div className="card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={18}
              color="#64748b"
              style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="제목, 작성자, 내용으로 검색..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 0.9rem 0.65rem 2.5rem',
                borderRadius: '0.5rem',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                outline: 'none',
              }}
            />
          </div>
          <span style={{ fontSize: '0.85rem', color: '#475569', whiteSpace: 'nowrap' }}>
            총 <strong>{filteredPosts.length}</strong>건
          </span>
        </div>
      </div>

      {/* 게시글 목록 테이블 */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
              <th style={{ padding: '0.9rem 1rem', width: '70px', textAlign: 'center' }}>번호</th>
              <th style={{ padding: '0.9rem 1rem' }}>제목</th>
              <th style={{ padding: '0.9rem 1rem', width: '110px', textAlign: 'center' }}>첨부파일</th>
              <th style={{ padding: '0.9rem 1rem', width: '160px' }}>작성자</th>
              <th style={{ padding: '0.9rem 1rem', width: '150px' }}>작성일시</th>
              <th style={{ padding: '0.9rem 1rem', width: '80px', textAlign: 'center' }}>조회</th>
            </tr>
          </thead>
          <tbody>
            {filteredPosts.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                  등록된 게시글이 없습니다.
                </td>
              </tr>
            ) : (
              filteredPosts.map((post, idx) => (
                <tr
                  key={post.id}
                  onClick={() => handleOpenPost(post)}
                  style={{
                    borderBottom: '1px solid #e2e8f0',
                    cursor: 'pointer',
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '0.9rem 1rem', textAlign: 'center', color: '#64748b' }}>
                    {filteredPosts.length - idx}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: '#0f172a' }}>
                    {post.title}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', textAlign: 'center' }}>
                    {post.attachments.length > 0 ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.78rem',
                          color: 'var(--primary)',
                          background: '#eff6ff',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '999px',
                        }}
                      >
                        <Paperclip size={13} /> {post.attachments.length}
                      </span>
                    ) : (
                      <span style={{ color: '#94a3b8' }}>-</span>
                    )}
                  </td>
                  <td style={{ padding: '0.9rem 1rem', color: '#334155' }}>{post.author}</td>
                  <td style={{ padding: '0.9rem 1rem', color: '#64748b', fontSize: '0.84rem' }}>{post.createdAt}</td>
                  <td style={{ padding: '0.9rem 1rem', textAlign: 'center', color: '#64748b' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Eye size={14} /> {post.views}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 게시글 상세 보기 모달 */}
      {selectedPost && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(3px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '680px',
              background: '#ffffff',
              borderRadius: '1rem',
              border: '1px solid #cbd5e1',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '1rem',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#0f172a' }}>{selectedPost.title}</h2>
                <div style={{ marginTop: '0.4rem', fontSize: '0.82rem', color: '#64748b', display: 'flex', gap: '1rem' }}>
                  <span>작성자: {selectedPost.author}</span>
                  <span>작성일시: {selectedPost.createdAt}</span>
                  <span>조회수: {selectedPost.views}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', maxHeight: '65vh', overflowY: 'auto' }}>
              <div
                style={{
                  whiteSpace: 'pre-wrap',
                  lineHeight: 1.65,
                  color: '#1e293b',
                  fontSize: '0.95rem',
                  minHeight: '120px',
                }}
              >
                {selectedPost.content}
              </div>

              {selectedPost.attachments.length > 0 && (
                <div
                  style={{
                    marginTop: '1.5rem',
                    padding: '1rem',
                    background: '#f8fafc',
                    borderRadius: '0.5rem',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ fontSize: '0.84rem', fontWeight: 'bold', color: '#334155', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Paperclip size={15} /> 첨부파일 ({selectedPost.attachments.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {selectedPost.attachments.map((file, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.5rem 0.75rem',
                          background: '#ffffff',
                          borderRadius: '0.4rem',
                          border: '1px solid #e2e8f0',
                          fontSize: '0.85rem',
                        }}
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#0f172a' }}>
                          <FileText size={15} color="var(--primary)" />
                          {file.name}
                          <span style={{ color: '#64748b', fontSize: '0.78rem' }}>({file.size})</span>
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.78rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          onClick={() => alert(`'${file.name}' 파일 다운로드를 시작합니다.`)}
                        >
                          <Download size={13} /> 다운로드
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div
              style={{
                padding: '1rem 1.5rem',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: '#f8fafc',
              }}
            >
              <button
                type="button"
                className="btn btn-outline"
                style={{ color: 'var(--danger)', borderColor: 'var(--danger)', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                onClick={() => handleDeletePost(selectedPost.id)}
              >
                <Trash2 size={15} /> 삭제
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setSelectedPost(null)}>
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 글쓰기 모달 */}
      {isWriteModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.6)',
            backdropFilter: 'blur(3px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
        >
          <form
            onSubmit={handleCreatePost}
            style={{
              width: '100%',
              maxWidth: '640px',
              background: '#ffffff',
              borderRadius: '1rem',
              border: '1px solid #cbd5e1',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '1.15rem 1.5rem',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0f172a' }}>새 게시글 작성</h3>
              <button
                type="button"
                onClick={() => setIsWriteModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  제목 *
                </label>
                <input
                  type="text"
                  placeholder="게시글 제목을 입력하세요"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.92rem',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  작성자
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={e => setAuthor(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.92rem',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  내용 *
                </label>
                <textarea
                  rows={6}
                  placeholder="내용을 입력하세요"
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.92rem',
                    resize: 'vertical',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 'bold', color: '#334155', display: 'block', marginBottom: '0.35rem' }}>
                  파일 첨부
                </label>
                <input
                  type="file"
                  id="board-file-upload"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => document.getElementById('board-file-upload')?.click()}
                  style={{ fontSize: '0.85rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                >
                  <Paperclip size={15} /> 파일 선택...
                </button>

                {attachments.length > 0 && (
                  <div style={{ marginTop: '0.65rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    {attachments.map((file, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '0.4rem 0.7rem',
                          background: '#f8fafc',
                          borderRadius: '0.4rem',
                          border: '1px solid #e2e8f0',
                          fontSize: '0.82rem',
                        }}
                      >
                        <span>
                          {file.name} <span style={{ color: '#64748b' }}>({file.size})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(idx)}
                          style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                padding: '1rem 1.5rem',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.5rem',
                background: '#f8fafc',
              }}
            >
              <button type="button" className="btn btn-outline" onClick={() => setIsWriteModalOpen(false)}>
                취소
              </button>
              <button type="submit" className="btn btn-primary">
                등록하기
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
