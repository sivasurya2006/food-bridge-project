import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  X, 
  ShieldAlert, 
  CheckCircle2, 
  User, 
  Package, 
  Info,
  Loader2
} from 'lucide-react';
import { api } from '../api/client';

const REPORT_CATEGORIES = [
  { id: 'Quality / Safety', label: 'Quality & Food Safety (Spoiled, Unsafe, or Expired)' },
  { id: 'No Show / Unfulfilled Pickup', label: 'No Show / Pickup Abandoned (Did not arrive)' },
  { id: 'Misleading Information', label: 'Quantity / Description Mismatch' },
  { id: 'Unprofessional Behavior', label: 'Unprofessional Conduct / Harassment' },
  { id: 'Fraud / Suspicious Listing', label: 'Suspicious / Fraudulent Activity' },
  { id: 'Damaged Containers / Hygiene', label: 'Packaging / Hygiene / Storage Violation' },
  { id: 'Other', label: 'Other Safety / Service Concern' },
];

export default function ReportUserModal({
  isOpen,
  onClose,
  targetUser = null, // { id, username, name, role } or string username
  donation = null,   // { id, title } or donation ID
  contextTitle = '',
  onSuccess = null
}) {
  const [category, setCategory] = useState(REPORT_CATEGORIES[0].id);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  // Derive target details
  const targetUsername = typeof targetUser === 'string' 
    ? targetUser 
    : (targetUser?.username || targetUser?.receiver_username || targetUser?.donor_username || '');

  const targetName = typeof targetUser === 'object' && targetUser 
    ? (targetUser.name || targetUser.receiver_org_name || targetUser.org_name || targetUser.first_name || targetUsername)
    : targetUsername;

  const targetUserId = typeof targetUser === 'object' && targetUser ? targetUser.id : null;

  const donationId = typeof donation === 'object' && donation ? donation.id : (donation || null);
  const donationTitle = typeof donation === 'object' && donation ? donation.title : '';

  useEffect(() => {
    if (isOpen) {
      setSubmitted(false);
      setError('');
      setDescription('');
      const defaultTitle = targetUsername 
        ? `Issue regarding @${targetUsername}${donationTitle ? ` - ${donationTitle}` : ''}`
        : (contextTitle || 'Safety Incident Report');
      setTitle(defaultTitle);
      setCategory(REPORT_CATEGORIES[0].id);
    }
  }, [isOpen, targetUsername, donationTitle, contextTitle]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!description.trim()) {
      setError('Please provide a detailed description of the issue.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        reported_user_id: targetUserId || undefined,
        reported_user_username: targetUsername || undefined,
        donation_id: donationId || undefined,
        category: category,
        title: title.trim() || `Report regarding @${targetUsername || 'user'}`,
        description: description.trim(),
      };

      await api.reportUser(payload);
      setSubmitted(true);
      if (onSuccess) onSuccess();
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err) {
      console.error('Failed to submit report:', err);
      const msg = err.response?.data?.error || err.response?.data?.detail || 'Failed to submit report. Please try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-fade-in">
      <div 
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-gray-100 overflow-hidden transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-rose-50/70 border-b border-rose-100 p-5 sm:p-6 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-rose-600 text-white flex items-center justify-center shadow-md shadow-rose-600/25 shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
                Report User or Incident
              </h3>
              <p className="text-xs text-rose-800 font-medium mt-0.5">
                FoodBridge Safety &amp; Quality Resolution
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-rose-100/50 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success View */}
        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-lg font-black text-gray-900">Report Successfully Submitted</h4>
              <p className="text-xs sm:text-sm text-gray-600 mt-1.5 max-w-sm mx-auto">
                Thank you for helping keep FoodBridge safe. Our platform administrators have received your report and are investigating.
              </p>
            </div>
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Closing window...
            </p>
          </div>
        ) : (
          /* Report Form */
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Target Information Card */}
            {(targetUsername || donationTitle) && (
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1.5 text-xs">
                {targetUsername && (
                  <div className="flex items-center gap-2 text-gray-800">
                    <User className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                      Reporting Account: <strong className="text-rose-700 font-bold">@{targetUsername}</strong>
                      {targetName && targetName !== targetUsername && (
                        <span className="text-gray-500 font-medium"> ({targetName})</span>
                      )}
                    </span>
                  </div>
                )}
                {donationTitle && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <Package className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="truncate">
                      Donation: <strong>{donationTitle}</strong>
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Incident Category */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                Reason / Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition cursor-pointer"
              >
                {REPORT_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            {/* Subject / Title */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
                Report Subject / Title <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief summary of the issue..."
                maxLength={200}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition"
              />
            </div>

            {/* Detailed Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Detailed Explanation <span className="text-rose-500">*</span>
                </label>
                <span className="text-[10px] text-gray-400 font-medium">
                  {description.length}/1000
                </span>
              </div>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what happened: pickup timings, communication history, food quality observation, or violations..."
                maxLength={1000}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-gray-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition resize-none"
              />
            </div>

            {/* Security Notice */}
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex items-start gap-2.5 text-[11px] text-amber-900 leading-relaxed">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                All complaints are escalated directly to platform administrators for investigation. Submitting false or misleading reports is a violation of our Terms of Service.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2.5 text-xs font-bold text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-600/25 transition flex items-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting Report...</span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="w-4 h-4" />
                    <span>Submit Report to Admin</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
