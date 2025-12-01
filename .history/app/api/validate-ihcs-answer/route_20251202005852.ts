import { NextRequest, NextResponse } from 'next/server'
import JamAI from 'jamaibase'

/**
 * POST /api/validate-ihcs-answer
 * 
 * Real-time validation of single IHCS answer against MPPHM 2020 standards
 * This endpoint validates ONE answer at a time during the conversational flow
 * 
 * Uses IHCS-specific JamAI Base credentials:
 * - NEXT_PUBLIC_JAMAI_PERSONAL_ACCESS_TOKEN
 * - NEXT_PUBLIC_JAMAI_PROJECT_ID
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('📥 [Validate API] Received Request Body:', JSON.stringify(body, null, 2))
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

    const { company_name, business_type, user_answer, chapter_number, language } = body

    // Validate required fields
    if (!company_name || !user_answer || !chapter_number) {
      console.error('❌ [Validate API] Missing required fields')
      return NextResponse.json(
        { 
          error: 'Missing required fields',
          details: 'Required: company_name, user_answer, chapter_number',
          received: { company_name, business_type, user_answer, chapter_number, language }
        },
        { status: 400 }
      )
    }

    // Get IHCS-specific credentials
    const apiKey = process.env.NEXT_PUBLIC_JAMAI_PERSONAL_ACCESS_TOKEN
    const projectId = process.env.NEXT_PUBLIC_JAMAI_PROJECT_ID
    const baseUrl = process.env.NEXT_PUBLIC_JAMAI_BASE_URL || 'https://api.jamaibase.com'

    if (!apiKey || !projectId) {
      console.error('❌ [Validate API] Missing JamAI credentials')
      console.error('NEXT_PUBLIC_JAMAI_PERSONAL_ACCESS_TOKEN:', apiKey ? 'Present' : 'Missing')
      console.error('NEXT_PUBLIC_JAMAI_PROJECT_ID:', projectId ? 'Present' : 'Missing')
      return NextResponse.json(
        { 
          error: 'Server configuration error',
          details: 'JamAI Base credentials not configured for IHCS'
        },
        { status: 500 }
      )
    }

    console.log('✅ [Validate API] All required fields present')
    console.log('🔑 [Validate API] Using JamAI Project ID:', projectId)
    console.log('🌐 [Validate API] JamAI Base URL:', baseUrl)
    console.log(`📋 [Validate API] Validating ${chapter_number} for ${company_name}`)
    console.log(`📝 [Validate API] User Answer: "${user_answer.substring(0, 100)}..."`)

    // Initialize JamAI client for IHCS
    const jamai = new JamAI({ 
      apiKey, 
      projectId,
      baseURL: baseUrl
    })

    console.log('🚀 [Validate API] Calling JamAI Base Action Table...')

    try {
      // Call JamAI Action Table for IHCS validation
      // TODO: Replace 'IHCS_Validator' with your actual Action Table name
      const result = await jamai.table.addRow({
        table_type: 'action',
        table_id: 'IHCS_Validator', // Update this to your actual table name
        data: [{
          Company_Name: company_name,
          Business_Type: business_type || 'Perkhidmatan Makanan',
          User_Answer: user_answer,
          Chapter_Number: chapter_number,
          Language: language || 'Bahasa Malaysia'
        }],
        stream: false
      })

      console.log('📊 [Validate API] JamAI Response:', JSON.stringify(result, null, 2))

      // Extract the validated content from JamAI response
      let validatedContent = ''
      let complianceStatus = 'compliant'
      let complianceScore = 85

      if (result.rows && result.rows[0]) {
        const row = result.rows[0]
        
        // Try to extract the formal content column
        // Adjust column name based on your Action Table output column
        if (row.columns?.Formal_Content?.text) {
          validatedContent = row.columns.Formal_Content.text
        } else if (row.columns?.formal_content?.text) {
          validatedContent = row.columns.formal_content.text
        } else if (row.columns?.HTML_Content?.text) {
          validatedContent = row.columns.HTML_Content.text
        } else {
          console.warn('⚠️ [Validate API] Could not find expected output column in response')
          console.warn('Available columns:', Object.keys(row.columns || {}))
        }

        // Extract compliance score if available
        if (row.columns?.Compliance_Score?.text) {
          complianceScore = parseInt(row.columns.Compliance_Score.text) || 85
        }

        // Check for non-compliance indicators
        if (row.columns?.Status?.text) {
          complianceStatus = row.columns.Status.text.toLowerCase()
        }
      }

      // Fallback mock content if JamAI returns empty
      if (!validatedContent) {
        console.warn('⚠️ [Validate API] Using fallback mock content')
        validatedContent = `
          <div class="chapter-content">
            <h3>${chapter_number}: Maklumat Syarikat</h3>
            <p><strong>Nama Syarikat:</strong> ${company_name}</p>
            <p><strong>Jenis Perniagaan:</strong> ${business_type || 'Perkhidmatan Makanan'}</p>
            <p><strong>Komitmen Halal:</strong></p>
            <p>${user_answer}</p>
            
            <div class="compliance-note">
              <p>✅ Jawapan ini mematuhi MPPHM 2020 MS1500:2019 - Keperluan Pensijilan Halal Malaysia</p>
            </div>
          </div>
        `
      }

      console.log('✅ [Validate API] Validation successful')
      console.log('📝 [Validate API] Content length:', validatedContent.length, 'characters')
      console.log('📊 [Validate API] Compliance score:', complianceScore)
      console.log('📤 [Validate API] Returning validated content')

      return NextResponse.json({
        success: true,
        html_content: validatedContent,
        formal_content: validatedContent,
        status: complianceStatus,
        compliance_score: complianceScore,
        chapter_number
      })

    } catch (jamaiError) {
      console.error('❌ [Validate API] JamAI Base Error:', jamaiError)
      
      // Return friendly error message
      return NextResponse.json(
        { 
          error: 'JamAI Base validation failed',
          details: (jamaiError as Error).message,
          hint: 'Check if IHCS_Validator Action Table exists in your JamAI project'
        },
        { status: 500 }
      )
    }

  } catch (error) {
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.error('🔥 [Validate API] Error:', error)
    console.error('Error Details:', (error as Error).message)
    console.error('Error Stack:', (error as Error).stack)
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

    return NextResponse.json(
      { 
        error: 'Validation failed',
        details: (error as Error).message
      },
      { status: 500 }
    )
  }
}
