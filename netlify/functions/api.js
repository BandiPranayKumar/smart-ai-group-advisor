const axios = require('axios');

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function callGroq(prompt, retryCount = 0) {
  // In Netlify, env vars are at process.env natively if configured in Netlify UI
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    throw new Error('GROQ_API_KEY is not configured in Netlify Environment Variables.');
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
      throw new Error('API key is invalid or does not have permission.');
    }
    throw new Error(groqMsg ? `Groq API Error (${status}): ${groqMsg}` : axiosErr.message);
  }
}

// Handler
exports.handler = async (event, context) => {
  // Handle CORS
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }
  
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: 'Method Not Allowed' };
  }

  const action = event.queryStringParameters.action;
  let body = {};
  
  try {
    body = JSON.parse(event.body);
  } catch(e) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  try {
    let result = '';

    if (action === 'generate-groups') {
      const { groupName, groupDesc, members, groupSize } = body;
      if (!groupName || !members) throw new Error('Group Name and Member data are required.');
      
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

      result = await callGroq(prompt);

    } else if (action === 'analyze-group') {
      const { groupFormationContext, targetGroup, performanceInput } = body;
      if (!targetGroup || !performanceInput) throw new Error('Target group and performance input are required.');
      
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

      result = await callGroq(prompt);

    } else if (action === 'anonymous-feedback') {
      const { groupFormationContext, analysisContext, workProgress } = body;
      if (!workProgress) throw new Error('Work progress feedback is required.');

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

      result = await callGroq(prompt);

    } else if (action === 'career-guidance') {
      const { careerGoal, currentRole, currentSkills } = body;
      if (!careerGoal || !currentRole) throw new Error('Career goal and current role are required.');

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

      result = await callGroq(prompt);

    } else {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Unknown action parameter' }) };
    }

    return { statusCode: 200, headers, body: JSON.stringify({ success: true, result }) };

  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
