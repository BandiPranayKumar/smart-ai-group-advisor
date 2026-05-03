const axios = require('axios');
require('dotenv').config();

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function callGroq(prompt, retryCount = 0) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    throw new Error('GROQ_API_KEY is not configured. Please set it in backend/.env file.');
  }

  try {
    const response = await axios.post(
      GROQ_API_URL,
      {
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 2048,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        timeout: 30000
      }
    );

    const text = response.data.choices?.[0]?.message?.content;
    if (!text) throw new Error('No response from Groq API');
    return text;
  } catch (axiosErr) {
    const status = axiosErr.response?.status;
    const groqMsg = axiosErr.response?.data?.error?.message;
    console.error('Groq API Error:', status, groqMsg || axiosErr.message);

    // Auto-retry once on rate limit (429)
    if (status === 429 && retryCount === 0) {
      console.log('Rate limit hit — retrying after 15 seconds...');
      await sleep(15000);
      return callGroq(prompt, 1);
    }

    if (status === 429) {
      throw new Error('Rate limit exceeded. Please wait 30 seconds and try again.');
    }
    if (status === 400) {
      throw new Error('Invalid request to Groq API. Please check your input.');
    }
    if (status === 401 || status === 403) {
      throw new Error('API key is invalid or does not have permission. Please check your GROQ_API_KEY.');
    }
    throw new Error(groqMsg ? `Groq API Error (${status}): ${groqMsg}` : axiosErr.message);
  }
}

// 1. Group Formation
exports.generateGroups = async (req, res) => {
  try {
    const { groupName, groupDesc, members, groupSize } = req.body;
    if (!groupName || !members) {
      return res.status(400).json({ error: 'Group Name and Member data are required.' });
    }
    
    const prompt = `You are an expert team formation advisor. 
Create perfectly balanced student groups based on the following input:

Project/Assignment Name: ${groupName}
Project Description: ${groupDesc || 'General project'}
Number of Members Per Group: ${groupSize || 4}

List of Members & Roles to sort:
${members}

Instructions:
1. Distribute members into groups of size ${groupSize}.
2. Ensure skill sets and roles are somewhat balanced across groups.
3. Explicitly list the member names and their roles in each newly formed group.
4. Give a brief explanation of why this grouping makes sense for the project context.

Format the output cleanly using Markdown blocks. Use bold headers for each group.`;

    const result = await callGroq(prompt);
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 2. Group Health Analysis
exports.analyzeGroup = async (req, res) => {
  try {
    const { groupFormationContext, targetGroup, performanceInput } = req.body;
    if (!targetGroup || !performanceInput) {
      return res.status(400).json({ error: 'Target group and performance input are required.' });
    }
    
    const prompt = `You are an expert project manager and workflow analyst. 
You are analyzing a specific team's performance based on previous context and recent activity.

Context info (How groups were formed):
${groupFormationContext}

---
Target Group to Analyze: ${targetGroup}
Recent Group Activity/Performance:
${performanceInput}

Instructions:
1. PERFORMANCE CHART (JSON): Evaluate each member mentioned in the performance input and assign them a performance score out of 20 (where 20 is excellent/completed, 0 is very poor). Output the data as valid JSON wrapped in a markdown code block (\`\`\`json ... \`\`\`). Do NOT use JSON within the rest of your text. Format:
\`\`\`json
{
  "chartData": {
    "labels": ["Alice", "Bob", "Carol"],
    "data": [16, 8, 12]
  }
}
\`\`\`
*(Replace the example names and data with the actual evaluated members).*
2. IMPROVEMENT PARAGRAPH: Write one detailed paragraph evaluating their performance and outlining exactly how they should improve.
3. DO'S and DONT'S: Provide 3 Do's and 3 Don'ts for this specific group to ensure project success.

Do not include any other commentary. Keep formatting clean and professional.`;

    const result = await callGroq(prompt);
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 3. Anonymous Feedback
exports.anonymousFeedback = async (req, res) => {
  try {
    const { groupFormationContext, analysisContext, workProgress } = req.body;
    if (!workProgress) {
      return res.status(400).json({ error: 'Work progress feedback is required.' });
    }
    
    const prompt = `You are an expert communication coach and team facilitator. 
Provide extremely professional, highly constructive team feedback using the context provided by the workflow.

Context (Group Formation):
${groupFormationContext}

Context (Recent Analysis Summary):
${analysisContext}

User's Input on How the Work is Going right now:
"${workProgress}"

Instructions:
Based on the full context of how the group was formed, how they are performing, and the specific user's update above:
1. Provide a constructive, professional 2-3 paragraph summary evaluating the current situation.
2. Outline specific, actionable team feedback addressed to the whole group to solve any current bottlenecks mentioned.
3. Keep the tone empathetic, professional, and entirely focused on getting the project delivered effectively.

Format clearly using Markdown bold lines for headers.`;

    const result = await callGroq(prompt);
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// 4. Career Guidance
exports.careerGuidance = async (req, res) => {
  try {
    const { careerGoal, currentRole, currentSkills } = req.body;
    if (!careerGoal || !currentRole) {
      return res.status(400).json({ error: 'Career goal and current role are required.' });
    }
    
    const prompt = `You are an elite career counselor for the tech industry. 

Client Profile:
Current Role/Status: ${currentRole}
Current Skills: ${currentSkills || 'Not specified'}
Target Career Goal: ${careerGoal}

Instructions to build a Career Roadmap:
1. 🎯 THE PATH: Provide a step-by-step roadmap with 3 major milestones to get from the Current Role to the Career Goal.
2. 🛠️ SKILL GAPS: Identify 3 critical skills they currently lack and how exactly to learn them.
3. 💼 PROJECTS: Suggest 2 portfolio pieces they should build immediately.
4. 🚀 ACTION ITEM: Give one immediate, concrete task they can execute this week.

Keep it highly actionable and specifically tailored to the inputs. Format using Markdown.`;

    const result = await callGroq(prompt);
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
