export async function onRequest(context) {
    const { request, env } = context;
    const url = new URL(request.url);
    
    // 从环境变量获取配置
    const GITHUB_TOKEN = env.GITHUB_TOKEN;
    const username = env.GITHUB_USERNAME || 'KARY';
    
    // 支持查询参数
    const sort = url.searchParams.get('sort') || 'updated';
    const perPage = Math.min(parseInt(url.searchParams.get('per_page') || '10'), 30);
    const type = url.searchParams.get('type') || 'owner'; // owner, public, all
    
    try {
        const headers = {
            'Accept': 'application/vnd.github.v3+json',
            'User-Agent': 'NextFolio-App'
        };
        
        // 如果有 token 则添加认证
        if (GITHUB_TOKEN) {
            headers['Authorization'] = `token ${GITHUB_TOKEN}`;
        }
        
        const res = await fetch(
            `https://api.github.com/users/${username}/repos?sort=${sort}&per_page=${perPage}&type=${type}`,
            { headers }
        );
        
        if (!res.ok) {
            throw new Error(`GitHub API 错误: ${res.status} ${res.statusText}`);
        }
        
        const repos = await res.json();
        
        // 数据处理和优化
        const processedRepos = repos.map(repo => ({
            id: repo.id,
            name: repo.name,
            full_name: repo.full_name,
            description: repo.description,
            html_url: repo.html_url,
            homepage: repo.homepage,
            stargazers_count: repo.stargazers_count,
            forks_count: repo.forks_count,
            language: repo.language,
            topics: repo.topics || [],
            created_at: repo.created_at,
            updated_at: repo.updated_at,
            pushed_at: repo.pushed_at,
            size: repo.size,
            open_issues_count: repo.open_issues_count,
            license: repo.license?.name || null,
            visibility: repo.visibility
        }));
        
        return new Response(JSON.stringify({
            success: true,
            count: processedRepos.length,
            username: username,
            data: processedRepos
        }), {
            headers: { 
                'Content-Type': 'application/json',
                'Cache-Control': 'public, max-age=300' // 缓存 5 分钟
            }
        });
        
    } catch (error) {
        return new Response(JSON.stringify({
            success: false,
            error: '获取 GitHub 项目失败',
            message: error.message
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}