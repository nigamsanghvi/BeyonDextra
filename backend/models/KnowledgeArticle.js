import mongoose from 'mongoose';

const knowledgeArticleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true },
    category: { type: String, required: true, trim: true },
    tags: [{ type: String }],
    summary: { type: String, required: true },
    content: { type: String, required: true },
    codeExample: { type: String, default: '' },
    relatedRoute: { type: String, default: '/courses' },
  },
  { timestamps: true }
);

knowledgeArticleSchema.index({ title: 'text', summary: 'text', content: 'text', tags: 'text' });

const KnowledgeArticle = mongoose.model('KnowledgeArticle', knowledgeArticleSchema);
export default KnowledgeArticle;
