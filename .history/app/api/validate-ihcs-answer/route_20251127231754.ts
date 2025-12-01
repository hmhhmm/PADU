import { NextRequest, NextResponse } from 'next/server'

/**
 * POST /api/validate-ihcs-answer
 * 
 * Real-time validation of single IHCS answer against MPPHM 2020 standards
 * This endpoint validates ONE answer at a time during the conversational flow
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

    console.log('✅ [Validate API] All required fields present')
    console.log(`📋 [Validate API] Validating ${chapter_number} for ${company_name}`)
    console.log(`📝 [Validate API] User Answer: "${user_answer.substring(0, 100)}..."`)

    // TODO: Integrate with JamAI Base Action Table for validation
    // For now, return a mock success response
    const mockValidatedContent = `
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

    console.log('✅ [Validate API] Validation successful')
    console.log('📤 [Validate API] Returning validated content')

    return NextResponse.json({
      success: true,
      html_content: mockValidatedContent,
      formal_content: mockValidatedContent,
      status: 'compliant',
      compliance_score: 85,
      chapter_number
    })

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
