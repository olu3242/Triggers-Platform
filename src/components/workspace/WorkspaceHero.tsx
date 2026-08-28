interface WorkspaceHeroProps {
  title: string;
  subtitle: string;
  icon?: React.ReactNode;
}

export function WorkspaceHero({ title, subtitle, icon }: WorkspaceHeroProps) {
  return (
    <div className="bg-gradient-to-r from-slate-800 to-slate-700 border-b border-slate-600 px-8 py-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-4 mb-4">
          {icon && (
            <div className="bg-blue-500/20 p-3 rounded-lg">
              {icon}
            </div>
          )}
          <h1 className="text-4xl font-bold text-white">{title}</h1>
        </div>
        <p className="text-slate-300 text-lg">{subtitle}</p>
      </div>
    </div>
  );
}
