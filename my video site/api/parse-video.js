export async function onRequest(context) {
    const { request } = context;
    const url = new URL(request.url);
    const videoUrl = url.searchParams.get('url') || '';
    
    try {
        const result = parseVideoUrl(videoUrl);
        
        if (!result.platform || !result.videoId) {
            return new Response(JSON.stringify({ 
                error: '不支持的视频链接格式',
                supported: ['YouTube', 'Bilibili']
            }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        
        return new Response(JSON.stringify(result), {
            headers: { 
                'Content-Type': 'application/json',
                'Cache-Control': 'public, max-age=3600'
            }
        });
    } catch (error) {
        return new Response(JSON.stringify({ 
            error: '解析失败',
            message: error.message 
        }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}

function parseVideoUrl(videoUrl) {
    let platform = '';
    let videoId = '';
    let embedUrl = '';
    let title = '';
    
    // YouTube 解析（支持多种格式）
    if (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) {
        platform = 'youtube';
        
        // 标准格式: https://www.youtube.com/watch?v=VIDEO_ID
        if (videoUrl.includes('v=')) {
            videoId = videoUrl.split('v=')[1]?.split('&')[0];
        } 
        // 短链接: https://youtu.be/VIDEO_ID
        else if (videoUrl.includes('youtu.be/')) {
            videoId = videoUrl.split('youtu.be/')[1]?.split('?')[0];
        }
        // 嵌入格式: https://www.youtube.com/embed/VIDEO_ID
        else if (videoUrl.includes('/embed/')) {
            videoId = videoUrl.split('/embed/')[1]?.split('?')[0];
        }
        
        embedUrl = `https://www.youtube.com/embed/${videoId}`;
    } 
    // Bilibili 解析（支持 BV 和 av 号）
    else if (videoUrl.includes('bilibili.com') || videoUrl.includes('b23.tv')) {
        platform = 'bilibili';
        
        // BV 号格式: https://www.bilibili.com/video/BV1xx411c7XZ
        const bvMatch = videoUrl.match(/[\/\?]([Bb][Vv][A-Za-z0-9]+)/);
        if (bvMatch) {
            videoId = bvMatch[1];
            embedUrl = `https://player.bilibili.com/player.html?bvid=${videoId}&high_quality=1`;
        } 
        // av 号格式: https://www.bilibili.com/video/av170001
        else {
            const avMatch = videoUrl.match(/[\/\?]av(\d+)/);
            if (avMatch) {
                videoId = `av${avMatch[1]}`;
                embedUrl = `https://player.bilibili.com/player.html?aid=${avMatch[1]}&high_quality=1`;
            }
        }
    }
    
    return { 
        platform, 
        videoId, 
        embedUrl,
        originalUrl: videoUrl,
        timestamp: new Date().toISOString()
    };
}