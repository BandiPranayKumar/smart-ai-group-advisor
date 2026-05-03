// Netlify Serverless Function for Groq API

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured in Netlify environment variables.');
  }

  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 2048,
    })
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `API Error: ${response.status}`);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text) throw new Error('No response content from API');
  return text;
}

exports.handler = async (event) => {
  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  // Handle CORS preflight just in case
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };

  try {
    const action = event.queryStringParameters.action;
    const body = JSON.parse(event.body || '{}');
    let prompt = "";

    // 1. Group Formation
    if (action === 'generate-groups') {
      if (!body.groupName || !body.members) return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }), headers };
      prompt = `You are an expert team formation advisor. 
Create perfectly balanced student groups based on the following input:

Project/Assignment Name: ${body.groupName}
Project Description: ${body.groupDesc || 'General project'}
Number of Members Per Group: ${body.groupSize || 4}

List of Members & Roles to sort:
${body.members}

Instructions:
1. Distribute members into groups of size ${body.groupSize}.
2. Ensure skill sets and roles are somewhat balanced across groups.
3. Explicitly list the member names and their roles in each newly formed group.
4. Give a brief explanation of why this grouping makes sense for the project context.

Format the output cleanly using Markdown blocks. Use bold headers for each group.`;

    // 2. Analyze Group
    } else if (action === 'analyze-group') {
      if (!body.targetGroup || !body.performanceInput) return { statusCode: 400, body: JSON.stringify({ error: 'Missing required fields' }), headers };
      prompt = `You are an expert project manager and workflow analyst. 
You are analyzing a specific team's performance based on previous context and recent activity.

Context info (How groups were formed):
${body.groupFormationContext}

---
Target Group to Analyze: ${body.targetGroup}
Recent Group Activity/Performance:
${body.performanceInput}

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

    // 3. Anonymous Feedback
    } else if (action === 'anonymous-feedback') {
      if (!body.workProgress) return { statusCode: 400, body: JSON.stringify({ error: 'Missing feedback' }), headers };
      prompt = `You are an expert communication coach and team facilitator. 
Provide extremely professional, highly constructive team feedback using the context provided by the workflow.

Context (Group Formation):
${body.groupFormationContext}

Context (Recent Analysis Summary):
${body.analysisContext}

User's Input on How the Work is Going right now:
"${body.workProgress}"

Instructions:
Based on the full context of how the group was formed, how they are performing, and the specific user's update above:
1. Provide a constructive, professional 2-3 paragraph summary evaluating the current situation.
2. Outline specific, actionable team feedback addressed to the whole group to solve any current bottlenecks mentioned.
3. Keep the tone empathetic, professional, and entirely focused on getting the project delivered effectively.

Format clearly using Markdown bold lines for headers.`;

    // 4. Career Guidance
    } else if (action === 'career-guidance') {
      if (!body.careerGoal || !body.currentRole) return { statusCode: 400, body: JSON.stringify({ error: 'Missing fields' }), headers };
      prompt = `You are an elite career counselor for the tech industry. 

Client Profile:
Current Role/Status: ${body.currentRole}
Current Skills: ${body.currentSkills || 'Not specified'}
Target Career Goal: ${body.careerGoal}

Instructions to build a Career Roadmap:
1. 🎯 THE PATH: Provide a step-by-step roadmap with 3 major milestones to get from the Current Role to the Career Goal.
2. 🛠️ SKILL GAPS: Identify 3 critical skills they currently lack and how exactly to learn them.
3. 💼 PROJECTS: Suggest 2 portfolio pieces they should build immediately.
4. 🚀 ACTION ITEM: Give one immediate, concrete task they can execute this week.

Keep it highly actionable and specifically tailored to the inputs. Format using Markdown.`;
    } else {
      return { statusCode: 400, body: JSON.stringify({ error: 'Invalid action provided' }), headers };
    }

    // Call API
    const result = await callGroq(prompt);
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true, result })
    };

  } catch (error) {
    console.error(error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: error.message || "Internal server error" })
    };
  }
};
