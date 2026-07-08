import React, { useState, useEffect } from 'react';
import { collegesAPI } from '../../services/api';
import api from '../../services/api';

const CollegeDocuments = () => {
  const [college, setCollege] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' });
  const [approvalFile, setApprovalFile] = useState(null);
  const [authFile, setAuthFile] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/colleges/me');
      setCollege(res.data);
    } catch {
      // college not found
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!approvalFile && !authFile) {
      setMsg({ text: 'Please select at least one document to upload.', type: 'error' });
      return;
    }
    setMsg({ text: '', type: '' });
    setUploading(true);
    const fd = new FormData();
    if (approvalFile) fd.append('approval_letter', approvalFile);
    if (authFile) fd.append('auth_doc', authFile);
    try {
      await api.post('/colleges/documents', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMsg({ text: 'Documents uploaded successfully! Admin will verify shortly.', type: 'success' });
      setApprovalFile(null);
      setAuthFile(null);
      load();
    } catch (err) {
      setMsg({ text: err.response?.data?.detail || 'Upload failed.', type: 'error' });
    }
    setUploading(false);
  };

  if (loading) return <div className="flex justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-sail-navy border-t-transparent"></div></div>;

  return (
    <div className="space-y-6 max-w-2xl">
      {msg.text && (
        <div className={`p-4 rounded-xl text-xs font-semibold ${msg.type === 'success' ? 'bg-teal-100 text-teal-800' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      {/* College status card */}
      {college && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
          <h3 className="font-bold text-slate-800 mb-3">College Status</h3>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div><p className="text-slate-400">College Name</p><p className="font-bold text-slate-800">{college.name}</p></div>
            <div><p className="text-slate-400">Category</p><p className="font-bold text-slate-800">{college.category} · Rank #{college.nirf_rank}</p></div>
            <div><p className="text-slate-400">Placement Officer</p><p className="font-bold text-slate-800">{college.placement_officer_name}</p></div>
            <div>
              <p className="text-slate-400">Verification</p>
              <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-bold border mt-0.5 ${college.is_verified ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                {college.is_verified ? '✓ Verified' : '⏳ Pending Admin Review'}
              </span>
            </div>
          </div>
          {(college.approval_letter_url || college.auth_doc_url) && (
            <div className="mt-4 pt-4 border-t border-slate-100 flex gap-3">
              {college.approval_letter_url && (
                <a href={`http://localhost:8000/${college.approval_letter_url}`} target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">
                  📄 View Approval Letter
                </a>
              )}
              {college.auth_doc_url && (
                <a href={`http://localhost:8000/${college.auth_doc_url}`} target="_blank" rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold">
                  📄 View Auth Document
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Upload form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-card">
        <h3 className="font-bold text-slate-800 mb-2">Upload Verification Documents</h3>
        <p className="text-xs text-slate-400 mb-5">Upload signed/stamped documents for SAIL admin verification. Accepted formats: PDF, JPG, PNG.</p>
        <form onSubmit={handleUpload} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Approval / Affiliation Letter (optional)</label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => setApprovalFile(e.target.files[0])}
              className="w-full" />
          </div>
          <div>
            <label className="block text-slate-500 font-semibold mb-1">Authorization Document — Placement Authority (optional)</label>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => setAuthFile(e.target.files[0])}
              className="w-full" />
          </div>
          <button type="submit" disabled={uploading}
            className="px-6 py-2.5 bg-sail-accent hover:bg-red-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-md disabled:opacity-50">
            {uploading ? 'Uploading...' : 'Submit Documents'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CollegeDocuments;
