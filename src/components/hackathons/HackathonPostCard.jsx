import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Share2,
  BadgeCheck,
  Send,
  Trash2,
  Check,
  Copy,
  ExternalLink,
  Trophy,
  X,
} from 'lucide-react';
import Avatar from '../ui/Avatar';
import { competitionApi, errMsg, resolveFileUrl } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export function timeAgo(dateStr) {
  if (!dateStr) return 'Just now';
  const diff = Math.max(0, Date.now() - new Date(dateStr).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
}

export default function HackathonPostCard({ post, onUpdated, onDeleted, showCompetitionLink = true }) {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [liked, setLiked] = useState(Boolean(post.likedByMe));
  const [likesCount, setLikesCount] = useState(Number(post.likesCount) || 0);
  const [likeBusy, setLikeBusy] = useState(false);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState(Array.isArray(post.comments) ? post.comments : []);
  const [commentText, setCommentText] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentErr, setCommentErr] = useState('');

  const [sharesCount, setSharesCount] = useState(Number(post.sharesCount) || 0);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canDelete =
    isAuthenticated &&
    user &&
    (user.role === 'admin' ||
      user.role === 'super_admin' ||
      user.role === 'entity_admin' ||
      String(user._id) === String(post.authorId));

  const shareUrl = `${window.location.origin}/hackathons/${post.competitionId}?tab=posts&post=${post._id}`;

  const handleLike = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);
    try {
      const res = await competitionApi.togglePostLike(post._id);
      setLiked(res.liked);
      setLikesCount(res.likesCount);
      onUpdated?.({ ...post, likedByMe: res.liked, likesCount: res.likesCount });
    } catch {
      // ignore transient errors
    } finally {
      setLikeBusy(false);
    }
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const text = commentText.trim();
    if (!text) return;
    setCommentBusy(true);
    setCommentErr('');
    try {
      const res = await competitionApi.commentPost(post._id, text);
      const nextComments = [...comments, res.comment];
      setComments(nextComments);
      setCommentText('');
      onUpdated?.({ ...post, comments: nextComments, commentsCount: nextComments.length });
    } catch (ex) {
      setCommentErr(errMsg(ex));
    } finally {
      setCommentBusy(false);
    }
  };

  const bumpShare = async () => {
    try {
      const res = await competitionApi.sharePost(post._id);
      setSharesCount(res.sharesCount);
    } catch {
      // ignore
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      await bumpShare();
      setTimeout(() => {
        setCopied(false);
        setShareMenuOpen(false);
      }, 1400);
    } catch {
      // ignore
    }
  };

  const handleWhatsAppShare = async () => {
    await bumpShare();
    const text = `${post.competitionTitle ? `🔥 ${post.competitionTitle}\n` : ''}${(post.caption || '').slice(0, 180)}\n\nCheck it out on TeamMatch: ${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    setShareMenuOpen(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post permanently?')) return;
    setDeleting(true);
    try {
      await competitionApi.deletePost(post.competitionId, post._id);
      onDeleted?.(post._id);
    } catch {
      setDeleting(false);
    }
  };

  return (
    <>
      <article className="rounded-2xl bg-[var(--card)] border border-[var(--border)] shadow-[0_2px_12px_rgba(15,23,42,0.04)] overflow-hidden transition-all hover:border-[#6C63FF]/35">
        {/* Post Header */}
        <div className="p-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Avatar
              user={{ _id: post.authorId, name: post.authorName || post.entityName, avatar: post.authorAvatar }}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-extrabold text-[14px] text-[var(--text-primary)] truncate">
                  {post.authorName || 'Organizer'}
                </span>
                {post.entityVerified && (
                  <BadgeCheck className="w-4 h-4 text-[#0A66C2] shrink-0" title="Verified Organizer" />
                )}
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#6C63FF]/10 text-[#6C63FF]">
                  {post.authorRole === 'admin' || post.authorRole === 'super_admin'
                    ? 'TeamMatch Official'
                    : 'Organizer'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                {post.entityName && <span className="truncate max-w-[200px]">{post.entityName}</span>}
                {post.entityName && <span>•</span>}
                <span>{timeAgo(post.createdAt)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {showCompetitionLink && post.competitionId && (
              <Link
                to={`/hackathons/${post.competitionId}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] hover:border-[#6C63FF]/50 text-[11px] font-bold text-[#6C63FF] transition max-w-[200px]"
              >
                <Trophy className="w-3 h-3 shrink-0" />
                <span className="truncate">{post.competitionTitle}</span>
              </Link>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-red-600 hover:bg-red-500/10 transition cursor-pointer"
                title="Delete post"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Linked hackathon pill on mobile */}
        {showCompetitionLink && post.competitionId && (
          <div className="px-4 pb-2 sm:hidden">
            <Link
              to={`/hackathons/${post.competitionId}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[11px] font-bold text-[#6C63FF] max-w-full"
            >
              <Trophy className="w-3 h-3 shrink-0" />
              <span className="truncate">{post.competitionTitle}</span>
            </Link>
          </div>
        )}

        {/* Post Caption / Description */}
        {post.caption && (
          <div className="px-4 pb-3 space-y-2">
            <p className="text-[14px] text-[var(--text-primary)] leading-relaxed whitespace-pre-line break-words">
              {post.caption}
            </p>
            {(post.tags || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {post.tags.map((t, idx) => (
                  <span key={idx} className="text-[12px] font-semibold text-[#0A66C2] dark:text-sky-400">
                    #{String(t).replace(/^#/, '')}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Post Photo */}
        {post.imageUrl && (
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            className="block w-full bg-black/5 dark:bg-white/5 overflow-hidden border-y border-[var(--border)]/60 cursor-zoom-in"
          >
            <img
              src={resolveFileUrl(post.imageUrl)}
              alt={post.caption?.slice(0, 80) || post.competitionTitle || 'Hackathon update'}
              className="w-full max-h-[480px] object-cover hover:scale-[1.01] transition-transform duration-300"
              loading="lazy"
            />
          </button>
        )}

        {/* Engagement Stats Strip */}
        <div className="px-4 py-2 flex items-center justify-between text-[11.5px] text-[var(--text-secondary)] border-b border-[var(--border)]/60">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1 font-medium">
              <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-500 text-rose-500' : 'text-rose-500'}`} />
              {likesCount} {likesCount === 1 ? 'like' : 'likes'}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCommentsOpen((o) => !o)}
              className="hover:underline cursor-pointer"
            >
              {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
            </button>
            <span>
              {sharesCount} {sharesCount === 1 ? 'share' : 'shares'}
            </span>
          </div>
        </div>

        {/* Action Buttons Row (Like / Comment / Share / View Hackathon) */}
        <div className="px-2 py-1.5 grid grid-cols-3 sm:grid-cols-4 gap-1 relative">
          <button
            type="button"
            onClick={handleLike}
            disabled={likeBusy}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12.5px] font-bold transition cursor-pointer ${
              liked
                ? 'text-rose-600 bg-rose-500/10'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{liked ? 'Liked' : 'Like'}</span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((o) => !o)}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12.5px] font-bold transition cursor-pointer ${
              commentsOpen
                ? 'text-[#0A66C2] bg-[#0A66C2]/10'
                : 'text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-[#0A66C2]'
            }`}
          >
            <MessageCircle className="w-4 h-4" />
            <span>Comment</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShareMenuOpen((o) => !o)}
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12.5px] font-bold text-[var(--text-secondary)] hover:bg-[var(--surface)] hover:text-emerald-600 transition cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
            {shareMenuOpen && (
              <div className="absolute right-0 bottom-12 z-30 w-48 rounded-xl bg-[var(--card)] border border-[var(--border)] shadow-xl p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-semibold hover:bg-[var(--surface)] cursor-pointer text-left"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Link Copied!' : 'Copy Post Link'}
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-semibold text-emerald-600 hover:bg-emerald-500/10 cursor-pointer text-left"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Share on WhatsApp
                </button>
              </div>
            )}
          </div>

          {showCompetitionLink && post.competitionId && (
            <Link
              to={`/hackathons/${post.competitionId}`}
              className="hidden sm:flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12.5px] font-bold text-[#6C63FF] hover:bg-[#6C63FF]/10 transition"
            >
              <span>View Event</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Comments Drawer */}
        {commentsOpen && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)]/50 p-4 space-y-3">
            {isAuthenticated ? (
              <form onSubmit={handleComment} className="flex items-start gap-2.5">
                <Avatar user={user} size="sm" />
                <div className="flex-1 flex gap-2">
                  <input
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 px-3.5 py-2 rounded-full border border-[var(--border)] bg-[var(--card)] text-[12.5px] outline-none focus:border-[#0A66C2]"
                  />
                  <button
                    type="submit"
                    disabled={commentBusy || !commentText.trim()}
                    className="px-3.5 py-2 rounded-full bg-[#0A66C2] text-white text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--card)] border border-[var(--border)] text-[12px]">
                <span className="text-[var(--text-secondary)]">Sign in to like or comment on posts.</span>
                <Link to="/login" className="px-3 py-1 rounded-full bg-[#0A66C2] text-white font-bold text-[11px]">
                  Sign In
                </Link>
              </div>
            )}

            {commentErr && <div className="text-[11.5px] text-red-500">{commentErr}</div>}

            {comments.length === 0 ? (
              <p className="text-[12px] text-[var(--text-secondary)] text-center py-2">
                No comments yet. Be the first to share your thoughts!
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {comments.map((c) => (
                  <div key={c._id} className="flex items-start gap-2.5">
                    <Avatar
                      user={{ _id: c.authorId, name: c.authorName, avatar: c.authorAvatar }}
                      size="xs"
                    />
                    <div className="flex-1 rounded-2xl bg-[var(--card)] border border-[var(--border)] px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[12px]">{c.authorName}</span>
                          {['organizer', 'admin', 'super_admin', 'entity_admin'].includes(c.authorRole) && (
                            <span className="px-1.5 py-0.2 rounded bg-[#6C63FF]/10 text-[#6C63FF] text-[9.5px] font-bold uppercase">
                              {c.authorRole === 'entity_admin' ? 'Admin' : c.authorRole}
                            </span>
                          )}
                        </div>
                        <span className="text-[10.5px] text-[var(--text-secondary)]">{timeAgo(c.createdAt)}</span>
                      </div>
                      <p className="text-[12.5px] text-[var(--text-primary)] mt-0.5 leading-snug break-words">
                        {c.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </article>

      {/* Lightbox Modal for full-size photo view */}
      {lightboxOpen && post.imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={resolveFileUrl(post.imageUrl)}
            alt={post.caption || 'Hackathon post photo'}
            className="max-w-full max-h-[88vh] rounded-xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
