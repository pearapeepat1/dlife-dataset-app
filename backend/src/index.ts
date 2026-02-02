import { Hono, Context } from 'hono';
import { cors } from 'hono/cors';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

type Bindings = {
    DB: D1Database;
    VIDEOS_BUCKET: R2Bucket;
    R2_ACCOUNT_ID: string;
    R2_ACCESS_KEY_ID: string;
    R2_SECRET_ACCESS_KEY: string;
    ALLOWED_ORIGIN: string;
    BUCKET_NAME: string;
};

const app = new Hono<{ Bindings: Bindings }>();

app.get('/', (c) => c.text('Dlife Backend is running! Access the frontend at http://localhost:3000'));
app.use('/api/*', cors());

// --- Utilities ---

const getS3Client = (env: Bindings) => {
    return new S3Client({
        region: 'auto',
        endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
        credentials: {
            accessKeyId: env.R2_ACCESS_KEY_ID,
            secretAccessKey: env.R2_SECRET_ACCESS_KEY,
        },
    });
};

// --- Auth (Simplified for Prototype) ---

app.post('/api/login', async (c) => {
    const { phone_number, name } = await c.req.json();

    // Check if user exists
    let user = await c.env.DB.prepare('SELECT * FROM users WHERE phone_number = ?').bind(phone_number).first();

    // If not, create new user
    if (!user) {
        if (!name) return c.json({ error: 'Name required for new user' }, 400);

        const { success } = await c.env.DB.prepare('INSERT INTO users (phone_number, name) VALUES (?, ?)')
            .bind(phone_number, name)
            .run();

        if (!success) return c.json({ error: 'Failed to create user' }, 500);
        user = await c.env.DB.prepare('SELECT * FROM users WHERE phone_number = ?').bind(phone_number).first();
    }

    return c.json({ user });
});

// --- Categories & Progress ---

app.get('/api/categories', async (c) => {
    const userId = c.req.query('user_id');

    // If userId provided, calculate progress
    if (userId) {
        const query = `
            SELECT c.*, 
            (SELECT COUNT(*) FROM words w WHERE w.category_id = c.id) as total_words,
            (SELECT COUNT(*) FROM submissions s 
             JOIN words w ON s.word_id = w.id 
             WHERE w.category_id = c.id AND s.user_id = ? AND s.status != 'rejected') as completed_count
            FROM categories c
        `;
        const { results } = await c.env.DB.prepare(query).bind(userId).all();
        return c.json(results);
    }

    const { results } = await c.env.DB.prepare('SELECT * FROM categories').all();
    return c.json(results);
});

// --- Words ---

app.get('/api/categories/:id/words', async (c) => {
    const categoryId = c.req.param('id');
    const userId = c.req.query('user_id');


    // Get words with completion status for specific user
    const query = `
        SELECT w.*, 
        CASE WHEN s.id IS NOT NULL THEN 1 ELSE 0 END as is_completed,
        s.status as submission_status,
        s.feedback as feedback
        FROM words w
        LEFT JOIN submissions s ON w.id = s.word_id AND s.user_id = ? AND s.status != 'rejected'
        WHERE w.category_id = ?
        ORDER BY w.id
    `;

    const { results } = await c.env.DB.prepare(query).bind(userId || 0, categoryId).all();

    // Also check for rejected submissions to show feedback
    if (userId) {
        const rejectedQuery = `
            SELECT word_id, feedback 
            FROM submissions 
            WHERE user_id = ? AND status = 'rejected'
        `;
        const { results: rejectedResults } = await c.env.DB.prepare(rejectedQuery).bind(userId).all();

        // Merge rejected feedback into results
        const rejectedMap = new Map((rejectedResults as any[]).map(r => [r.word_id, r.feedback]));
        (results as any[]).forEach(word => {
            if (rejectedMap.has(word.id)) {
                word.submission_status = 'rejected';
                word.feedback = rejectedMap.get(word.id);
            }
        });
    }

    return c.json(results);
});

// --- Upload / R2 Presigned URL ---

app.post('/api/upload-url', async (c) => {
    const { filename, fileType } = await c.req.json();

    if (!filename || !fileType) {
        return c.json({ error: 'Missing filename or fileType' }, 400);
    }

    const key = `raw/${crypto.randomUUID()}-${filename}`;
    const s3 = getS3Client(c.env);

    const command = new PutObjectCommand({
        Bucket: c.env.BUCKET_NAME,
        Key: key,
        ContentType: fileType,
    });

    // Calculate presigned URL (valid for 10 minutes)
    const url = await getSignedUrl(s3, command, { expiresIn: 600 });

    return c.json({ url, key });
});

// --- Submissions ---

app.post('/api/submissions', async (c) => {
    const body = await c.req.json();
    const { word_id, user_id, r2_object_key, r2_video_url, duration } = body;

    try {
        const { success } = await c.env.DB.prepare(
            `INSERT INTO submissions (word_id, user_id, r2_object_key, r2_video_url, status, duration) 
         VALUES (?, ?, ?, ?, 'pending', ?)`
        )
            .bind(word_id, user_id, r2_object_key, r2_video_url, duration)
            .run();

        return c.json({ success });
    } catch (e: any) {
        console.error("DB Insert Error:", e);
        return c.json({ error: e.message }, 500);
    }
});

// --- Admin ---

app.get('/api/admin/submissions', async (c) => {
    const { results } = await c.env.DB.prepare(
        `SELECT s.*, w.word_text, w.word_th, u.name as user_name, c.title_th as category_name 
      FROM submissions s
      JOIN words w ON s.word_id = w.id
      JOIN categories c ON w.category_id = c.id
      JOIN users u ON s.user_id = u.id
      ORDER BY s.created_at DESC`
    ).all();

    // Generate presigned URLs for viewing videos
    const s3 = getS3Client(c.env);
    const submissionsWithUrls = await Promise.all(
        (results as any[]).map(async (submission) => {
            try {
                const { GetObjectCommand } = await import('@aws-sdk/client-s3');
                const command = new GetObjectCommand({
                    Bucket: c.env.BUCKET_NAME,
                    Key: submission.r2_object_key,
                });
                const viewUrl = await getSignedUrl(s3, command, { expiresIn: 3600 }); // 1 hour
                return { ...submission, r2_video_url: viewUrl };
            } catch (error) {
                console.error('Error generating presigned URL:', error);
                return submission;
            }
        })
    );

    return c.json(submissionsWithUrls);
});

app.put('/api/submissions/:id/status', async (c) => {
    const id = c.req.param('id');
    const { status, feedback } = await c.req.json();

    if (!['pending', 'approved', 'rejected'].includes(status)) {
        return c.json({ error: 'Invalid status' }, 400);
    }

    const { success } = await c.env.DB.prepare('UPDATE submissions SET status = ?, feedback = ? WHERE id = ?')
        .bind(status, feedback || null, id)
        .run();
    return c.json({ success });
});

// --- Category Management ---

app.get('/api/admin/categories', async (c) => {
    const { results } = await c.env.DB.prepare(
        `SELECT c.*, 
        COUNT(DISTINCT w.id) as total_words,
        COUNT(DISTINCT CASE WHEN s.status = 'approved' THEN s.id END) as completed_submissions
        FROM categories c
        LEFT JOIN words w ON c.id = w.category_id
        LEFT JOIN submissions s ON w.id = s.word_id
        GROUP BY c.id`
    ).all();
    return c.json(results);
});

app.post('/api/admin/categories', async (c) => {
    const { name, title_th, icon } = await c.req.json();
    const { success } = await c.env.DB.prepare(
        'INSERT INTO categories (name, title_th, icon) VALUES (?, ?, ?)'
    ).bind(name, title_th, icon).run();
    return c.json({ success });
});

app.put('/api/admin/categories/:id', async (c) => {
    const id = c.req.param('id');
    const { name, title_th, icon } = await c.req.json();
    const { success } = await c.env.DB.prepare(
        'UPDATE categories SET name = ?, title_th = ?, icon = ? WHERE id = ?'
    ).bind(name, title_th, icon, id).run();
    return c.json({ success });
});

app.delete('/api/admin/categories/:id', async (c) => {
    const id = c.req.param('id');
    // Delete associated words first
    await c.env.DB.prepare('DELETE FROM words WHERE category_id = ?').bind(id).run();
    const { success } = await c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id).run();
    return c.json({ success });
});

// --- Word Management ---

app.get('/api/admin/words', async (c) => {
    const { results } = await c.env.DB.prepare(
        `SELECT w.*, 
        COUNT(CASE WHEN s.status = 'approved' THEN 1 END) as current_submissions
        FROM words w
        LEFT JOIN submissions s ON w.id = s.word_id
        GROUP BY w.id`
    ).all();
    return c.json(results);
});

app.post('/api/admin/words', async (c) => {
    const { category_id, word_text, word_th, target_quota } = await c.req.json();
    const { success } = await c.env.DB.prepare(
        'INSERT INTO words (category_id, word_text, word_th, target_quota) VALUES (?, ?, ?, ?)'
    ).bind(category_id, word_text, word_th, target_quota).run();
    return c.json({ success });
});

app.put('/api/admin/words/:id', async (c) => {
    const id = c.req.param('id');
    const { word_text, word_th, target_quota } = await c.req.json();
    const { success } = await c.env.DB.prepare(
        'UPDATE words SET word_text = ?, word_th = ?, target_quota = ? WHERE id = ?'
    ).bind(word_text, word_th, target_quota, id).run();
    return c.json({ success });
});

app.delete('/api/admin/words/:id', async (c) => {
    const id = c.req.param('id');
    const { success } = await c.env.DB.prepare('DELETE FROM words WHERE id = ?').bind(id).run();
    return c.json({ success });
});

// --- User Management ---

app.get('/api/admin/users', async (c) => {
    const { results } = await c.env.DB.prepare(
        `SELECT u.*, 
        COUNT(s.id) as total_submissions,
        COUNT(CASE WHEN s.status = 'approved' THEN 1 END) as approved,
        COUNT(CASE WHEN s.status = 'rejected' THEN 1 END) as rejected,
        COUNT(CASE WHEN s.status = 'pending' THEN 1 END) as pending
        FROM users u
        LEFT JOIN submissions s ON u.id = s.user_id
        GROUP BY u.id
        ORDER BY total_submissions DESC`
    ).all();
    return c.json(results);
});

app.post('/api/admin/users/:id/ban', async (c) => {
    const id = c.req.param('id');
    // Update user role to 'banned'
    const { success } = await c.env.DB.prepare(
        'UPDATE users SET role = ? WHERE id = ?'
    ).bind('banned', id).run();
    return c.json({ success });
});

// --- Data Export ---

app.get('/api/admin/export/:format', async (c) => {
    const format = c.req.param('format');
    const categoryId = c.req.query('category_id');

    let query = `
        SELECT s.*, w.word_text, w.word_th, u.name as user_name, u.phone_number, c.title_th as category_name
        FROM submissions s
        JOIN words w ON s.word_id = w.id
        JOIN categories c ON w.category_id = c.id
        JOIN users u ON s.user_id = u.id
        WHERE s.status = 'approved'
    `;

    if (categoryId) {
        query += ` AND c.id = ${categoryId}`;
    }

    const { results } = await c.env.DB.prepare(query).all();

    if (format === 'json') {
        return c.json(results, 200, {
            'Content-Disposition': `attachment; filename="dlife-export-${Date.now()}.json"`,
        });
    } else if (format === 'csv') {
        // Generate CSV
        const headers = ['id', 'word_th', 'word_text', 'category_name', 'user_name', 'phone_number', 'r2_object_key', 'r2_video_url', 'duration', 'created_at'];
        const csv = [
            headers.join(','),
            ...(results as any[]).map(row =>
                headers.map(h => `"${row[h] || ''}"`).join(',')
            )
        ].join('\n');

        return new Response(csv, {
            headers: {
                'Content-Type': 'text/csv',
                'Content-Disposition': `attachment; filename="dlife-export-${Date.now()}.csv"`,
            },
        });
    }

    return c.json({ error: 'Invalid format' }, 400);
});

export default app;
