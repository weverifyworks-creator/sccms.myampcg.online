import re

with open('src/weverify/pages/AdminDashboard.tsx', 'r') as f:
    code = f.read()

# 1. Remove floating chat button
chat_btn_start = code.find("{/* Live Chat Requests Floating Button */}")
if chat_btn_start != -1:
    chat_btn_end = code.find("{/* Live Chat Requests Modal */}", chat_btn_start)
    if chat_btn_end != -1:
        code = code[:chat_btn_start] + code[chat_btn_end:]

# 2. Remove chat modal
chat_modal_start = code.find("{/* Live Chat Requests Modal */}")
if chat_modal_start != -1:
    chat_modal_end = code.find("return (\n    <div className=\"min-h-screen bg-slate-50 flex\">", chat_modal_start)
    if chat_modal_end != -1:
        # Wait, the modal is in the body, but it's returned before `return (` ?
        # Actually in old_admin.tsx, the modal was at the end of the first return...
        pass

# Actually let's just find the chat modal inside the first early return or floating element.
chat_modal_str = "{/* Live Chat Requests Modal */}"
idx = code.find(chat_modal_str)
if idx != -1:
    end_idx = code.find("      {/* Admin Helpdesk Management Floating Module */}", idx)
    if end_idx != -1:
        code = code[:idx] + code[end_idx:]
    else:
        # Wait, if not found, it might be right before `return (`
        end_idx2 = code.find("  return (\n    <div", idx)
        if end_idx2 != -1:
            code = code[:idx] + code[end_idx2:]


# Remove chatSessions table inside activeView === 'tasks'
chat_table_start = code.find("{chatSessions.length > 0 && (\n                <div className=\"bg-white rounded-[2.5rem] border border-teal-200 shadow-2xl overflow-hidden\">")
if chat_table_start != -1:
    chat_table_end = code.find("              <div className=\"bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden\">\n                <div className=\"p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center\">\n                  <div>\n                    <h3 className=\"text-xl font-black text-slate-900 tracking-tight\">Current Working Queue</h3>", chat_table_start)
    if chat_table_end != -1:
        code = code[:chat_table_start] + code[chat_table_end:]


# Add sidebar items
sidebar_calendar = """              <button 
                onClick={() => setActiveView('calendar')}
                className={`w-full flex items-center space-x-3 p-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all ${activeView === 'calendar' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'}`}
              >
                <Calendar className={`w-5 h-5 ${activeView === 'calendar' ? 'text-indigo-500' : ''}`} />
                <span>Calendar</span>
              </button>"""

sidebar_new_items = """
              <button 
                onClick={() => setActiveView('grantWriter')}
                className={`w-full flex items-center space-x-3 p-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all ${activeView === 'grantWriter' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'}`}
              >
                <Briefcase className={`w-5 h-5 ${activeView === 'grantWriter' ? 'text-emerald-400' : ''}`} />
                <span>Grant Writer</span>
              </button>
              <button 
                onClick={() => setActiveView('reports')}
                className={`w-full flex items-center space-x-3 p-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all ${activeView === 'reports' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'}`}
              >
                <FileText className={`w-5 h-5 ${activeView === 'reports' ? 'text-pink-400' : ''}`} />
                <span>Reports</span>
              </button>
"""
code = code.replace(sidebar_calendar, sidebar_calendar + sidebar_new_items)


# Add admin menu items in the sidebar
admin_menu_integration = """                  <button 
                    onClick={() => setActiveView('integration')}
                    className={`w-full flex items-center space-x-3 p-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all ${activeView === 'integration' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'}`}
                  >
                    <Globe className={`w-5 h-5 ${activeView === 'integration' ? 'text-teal-500' : ''}`} />
                    <span>Integration</span>
                  </button>"""
admin_menu_new = """
                  <button 
                    onClick={() => {
                      setActiveView('adminFunctions');
                      setAdminSubTab('banner' as any);
                    }}
                    className={`w-full flex items-center space-x-3 p-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all ${activeView === 'adminFunctions' && adminSubTab === 'banner' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'}`}
                  >
                    <Bell className={`w-5 h-5 ${activeView === 'adminFunctions' && adminSubTab === 'banner' ? 'text-amber-400' : ''}`} />
                    <span>Announcements</span>
                  </button>
                  <button 
                    onClick={() => {
                      setActiveView('adminFunctions');
                      setAdminSubTab('intake' as any);
                    }}
                    className={`w-full flex items-center space-x-3 p-3 rounded-2xl text-sm font-black uppercase tracking-widest transition-all ${activeView === 'adminFunctions' && adminSubTab === 'intake' ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'}`}
                  >
                    <FolderOpen className={`w-5 h-5 ${activeView === 'adminFunctions' && adminSubTab === 'intake' ? 'text-indigo-400' : ''}`} />
                    <span>Client Intake</span>
                  </button>
"""
code = code.replace(admin_menu_integration, admin_menu_integration + admin_menu_new)

# Subtabs array
tabs_array = """                  {[
                    { id: 'agents', label: 'Agents', icon: Users },
                    { id: 'prospects', label: 'Bulk Prospects', icon: TrendingUp },
                    { id: 'logs', label: 'System Logs', icon: Database },
                    { id: 'tokens', label: 'Token Ledger', icon: CheckCircle2 }
                  ].map((tab) => ("""
new_tabs_array = """                  {[
                    { id: 'agents', label: 'Agents', icon: Users },
                    { id: 'prospects', label: 'Bulk Prospects', icon: TrendingUp },
                    { id: 'logs', label: 'System Logs', icon: Database },
                    { id: 'tokens', label: 'Token Ledger', icon: CheckCircle2 },
                    { id: 'banner', label: 'Banner', icon: Bell },
                    { id: 'intake', label: 'Intake', icon: FolderOpen }
                  ].map((tab) => ("""
code = code.replace(tabs_array, new_tabs_array)

# Add to admin functions view
admin_view_end = """              {adminSubTab === 'tokens' && (
                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden p-8">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight mb-6">Token Ledger & Supply</h3>
                  <div className="flex items-center justify-center p-12">
                    <p className="text-slate-500 font-medium">Token ledger integration pending initialization...</p>
                  </div>
                </div>
              )}"""

admin_view_new = """              {adminSubTab === 'tokens' && (
                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden p-8">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight mb-6">Token Ledger & Supply</h3>
                  <div className="flex items-center justify-center p-12">
                    <p className="text-slate-500 font-medium">Token ledger integration pending initialization...</p>
                  </div>
                </div>
              )}
              {adminSubTab === 'banner' && (
                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl p-8">
                  <div className="flex items-center space-x-4 mb-6">
                    <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center border border-blue-100">
                      <Bell className="w-8 h-8 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-slate-900 tracking-tight">Global Announcement Banner</h3>
                    </div>
                  </div>
                </div>
              )}
              {adminSubTab === 'intake' && (
                <ClientIntakeBatch />
              )}
"""
code = code.replace(admin_view_end, admin_view_new)


# Add new views at the end of the main section
integration_view = """          {activeView === 'integration' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl p-12">
                <div className="flex items-center space-x-4 mb-8">
                  <div className="w-16 h-16 bg-teal-50 rounded-2xl flex items-center justify-center border border-teal-100">
                    <Globe className="w-8 h-8 text-teal-600" />
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">System Integrations</h2>
                    <p className="text-slate-500 font-medium text-lg mt-1">Embed verification portals on your external sites.</p>
                  </div>
                </div>
                
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-4">Public Verification Portal Link</h3>
                  <div className="flex items-center space-x-4">
                    <input 
                      type="text" 
                      readOnly 
                      value={`${window.location.origin}/weverify/public/intake`}
                      className="flex-grow p-4 bg-white border border-slate-200 rounded-xl font-mono text-sm text-slate-600 outline-none"
                    />
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/weverify/public/intake`);
                        showNotification("Portal link copied to clipboard");
                      }}
                      className="px-6 py-4 bg-slate-900 text-white rounded-xl font-black text-sm uppercase tracking-widest hover:bg-slate-800 transition-colors"
                    >
                      Copy Link
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}"""

new_views = """
          {activeView === 'grantWriter' && (
            <ProjectGrantWriter />
          )}
          {activeView === 'reports' && (
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl p-8">
               <h2 className="text-2xl font-black text-slate-900">Reports</h2>
            </div>
          )}
"""
code = code.replace(integration_view, integration_view + "\n" + new_views)

# Wait, add SamGovIntegration inside integration_view
integration_view_new = integration_view.replace("            </div>\n          )}", "              <SamGovIntegration />\n            </div>\n          )}")
code = code.replace(integration_view, integration_view_new)


with open('src/weverify/pages/AdminDashboard.tsx', 'w') as f:
    f.write(code)

print("Done with rebuilding")
