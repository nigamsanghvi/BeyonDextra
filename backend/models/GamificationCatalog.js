import mongoose from 'mongoose';

const badgeDefinitionSchema = new mongoose.Schema(
  {
    badgeId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, default: 'Star' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const rewardItemSchema = new mongoose.Schema(
  {
    rewardId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    cost: { type: Number, required: true },
    icon: { type: String, default: 'Gift' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const BadgeDefinition = mongoose.model('BadgeDefinition', badgeDefinitionSchema);
export const RewardItem = mongoose.model('RewardItem', rewardItemSchema);
