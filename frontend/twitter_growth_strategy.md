
# 🐦 Twitter/X Growth Strategy — Issue #1005

## Overview

This document outlines the official Twitter/X growth strategy for the project.

## Goals

- Increase follower count by 25% per quarter
- Drive traffic to the platform via organic tweets
- Build community engagement around privacy, OSINT, and decentralized commerce

## Content Pillars

1. **Product Updates** — New features, bug fixes, and release announcements
2. **Educational Content** — Privacy tips, Monero/Tari guides, OSINT tutorials
3. **Community Highlights** — Showcase community contributions and use cases
4. **Thought Leadership** — Commentary on privacy, decentralization, and Web3

## Posting Schedule

| Day       | Content Type          | Frequency |
|-----------|-----------------------|-----------|
| Monday    | Product update        | 1x        |
| Tuesday   | Educational thread    | 1x        |
| Wednesday | Community spotlight   | 1x        |
| Thursday  | Engagement poll/Q&A   | 1x        |
| Friday    | Weekly recap          | 1x        |
| Weekend   | Retweets / engagement | As needed |

## Hashtag Strategy

- Primary: `#Privacy` `#Monero` `#Web3` `#OSINT`
- Secondary: `#DarkWeb` `#Decentralized` `#OpenSource`
- Campaign-specific: `#BuildInPublic` `#CryptoPayments`

## Engagement Tactics

- Reply to mentions within 24 hours
- Engage with privacy and crypto influencers
- Pin important announcements
- Use Twitter Spaces for community AMAs (monthly)
- Cross-post GitHub release notes as tweet threads

## Metrics to Track

- Follower growth rate (weekly)
- Impressions per tweet
- Engagement rate (likes + retweets + replies / impressions)
- Link clicks to platform
- Profile visits

## Automation Guidelines

- Use scheduling tools (Buffer, Hootsuite) for planned content
- Do NOT auto-follow/unfollow (violates ToS)
- Do NOT use bots for engagement
- Human review required before posting sensitive content

## Account Security

- Enable 2FA on the Twitter/X account
- Use a dedicated email for the account
- Rotate API keys quarterly if using the Twitter API
- Limit team members with posting access

## Twitter API Integration (Optional)

For automated announcements (e.g., new listings, order completions):

```javascript
// Example: Post tweet on new marketplace listing
const { TwitterApi } = require('twitter-api-v2');

const client = new TwitterApi({
  appKey: process.env.TWITTER_APP_KEY,
  appSecret: process.env.TWITTER_APP_SECRET,
  accessToken: process.env.TWITTER_ACCESS_TOKEN,
  accessSecret: process.env.TWITTER_ACCESS_SECRET,
});

async function tweetNewListing(listingTitle, listingUrl) {
  const tweet = `🆕 New listing on our marketplace: "${listingTitle}" — Check it out: ${listingUrl} #Privacy #Monero`;
  await client.v2.tweet(tweet);
}

module.exports = { tweetNewListing };
```

### Required Environment Variables

```
TWITTER_APP_KEY=your_app_key
TWITTER_APP_SECRET=your_app_secret
TWITTER_ACCESS_TOKEN=your_access_token
TWITTER_ACCESS_SECRET=your_access_secret
```

## Content Templates

### New Feature Announcement
```
🚀 New feature: [FEATURE NAME]

[1-2 sentence description]

✅ [Benefit 1]
✅ [Benefit 2]
✅ [Benefit 3]

Try it now: [LINK]

#Privacy #OpenSource
```

### Educational Thread Starter
```
🧵 Thread: Everything you need to know about [TOPIC]

1/ [Opening hook]

[Continue in replies...]
```

### Weekly Recap
```
📊 This week on [PROJECT NAME]:

• [Update 1]
• [Update 2]
• [Update 3]

Thanks to our community for [X] contributions this week! 🙏

#BuildInPublic
```

## Related Issues

- Issue #1005: Twitter/X Growth Strategy (this document)

## Last Updated

2026-08-08
