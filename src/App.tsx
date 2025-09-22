

import React, { useEffect, useState } from 'react';
import { Code, Camera, Palette, Globe, Briefcase, Quote, Users, TrendingUp } from 'lucide-react';
import { supabase } from "./lib/supabaseClient"

interface CaseStudy {
  id: string;
  title: string;
  icon: React.ReactNode;
  productiveForces: string;
  relationsOfProduction: string;
  example: string;
}

const caseStudies: CaseStudy[] = [
  {
    id: 'programming',
    title: 'Lập trình',
    icon: <Code className="w-8 h-8" />,
    productiveForces: 'Kỹ năng lập trình cao, tư duy logic, khả năng sáng tạo và giải quyết vấn đề phức tạp. Nhiệt huyết với công nghệ mới.',
    relationsOfProduction: 'Lương thấp so với năng suất, áp lực deadline phi lý, không có quyền quyết định trong dự án, bị đối xử như "máy code".',
    example: 'Một lập trình viên senior có thể tạo ra giá trị hàng tỷ đồng cho công ty nhưng chỉ nhận được 20-30 triệu/tháng, không có cổ phần hay quyền phát biểu.'
  },
  {
    id: 'media',
    title: 'Truyền thông',
    icon: <Camera className="w-8 h-8" />,
    productiveForces: 'Tài năng sáng tạo nội dung, kỹ năng truyền tải thông điệp, hiểu biết sâu về xã hội và khả năng tạo ảnh hưởng tích cực.',
    relationsOfProduction: 'Bị kiểm duyệt quá mức, áp lực rating và clickbait, lương thấp, thiếu bảo vệ pháp lý khi điều tra.',
    example: 'Phóng viên điều tra có thể tạo ra những bài báo có giá trị xã hội lớn nhưng phải sống trong lo sợ và thu nhập bấp bênh.'
  },
  {
    id: 'design',
    title: 'Thiết kế',
    icon: <Palette className="w-8 h-8" />,
    productiveForces: 'Khả năng sáng tạo nghệ thuật, hiểu biết về tâm lý học màu sắc, kỹ năng thẩm mỹ và tạo trải nghiệm người dùng.',
    relationsOfProduction: 'Khách hàng không hiểu giá trị thiết kế, yêu cầu "làm nhanh làm rẻ", không trả tiền đúng hạn, copy design.',
    example: 'Designer có thể tạo ra identity thương hiệu trị giá hàng trăm tỷ nhưng chỉ được trả vài triệu cho "cái logo đơn giản".'
  },
  {
    id: 'language',
    title: 'Ngôn ngữ',
    icon: <Globe className="w-8 h-8" />,
    productiveForces: 'Thành thạo nhiều ngôn ngữ, kỹ năng giao tiếp và văn hóa, khả năng dịch thuật chính xác và sáng tạo nội dung đa ngôn ngữ.',
    relationsOfProduction: 'Thị trường dịch thuật bị phá giá bởi công cụ AI, freelance thiếu ổn định, không có chế độ bảo hiểm xã hội.',
    example: 'Dịch giả văn học có thể dịch được những tác phẩm kinh điển nhưng thu nhập không đủ sống và phải làm thêm nghề khác.'
  },
  {
    id: 'business',
    title: 'Kinh doanh',
    icon: <Briefcase className="w-8 h-8" />,
    productiveForces: 'Tầm nhìn chiến lược, kỹ năng lãnh đạo, hiểu biết thị trường sâu rộng và khả năng tạo ra giá trị kinh tế.',
    relationsOfProduction: 'Hệ thống pháp lý phức tạp, thủ tục hành chính rườm rà, khó tiếp cận vốn, cạnh tranh không lành mạnh.',
    example: 'Doanh nhân khởi nghiệp có ý tưởng tuyệt vời nhưng phải dành 70% thời gian cho giấy phép thay vì phát triển sản phẩm.'
  }
];



function App() {
  const [selectedCase, setSelectedCase] = useState<string | null>(null);
  const [votes, setVotes] = useState({
    programming: 0,
    media: 0,
    design: 0,
    language: 0,
    business: 0,
  })

  const [hasVoted, setHasVoted] = useState(false)

  // Tạo fingerprint duy nhất cho mỗi browser
  const generateFingerprint = async () => {
    // Sử dụng các thuộc tính trình duyệt để tạo ID tương đối ổn định
    const fingerprint = [
      navigator.userAgent,
      navigator.language,
      navigator.hardwareConcurrency,
      screen.width,
      screen.height,
      new Date().getTimezoneOffset(),
    ].join('|')

    // Hash đơn giản
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(fingerprint))
    return Array.from(new Uint8Array(hash)).slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('')
  }

  // Load votes lần đầu và subscribe realtime
  useEffect(() => {
    const initVoteSystem = async () => {
      await loadVotes()
      await checkVoteStatus()
    }

    initVoteSystem()

    // Subscribe realtime
    const channel = supabase
      .channel("votes-changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "votes" },
        (payload) => {
          const sector = payload.new.sector as keyof typeof votes
          setVotes((prev) => ({
            ...prev,
            [sector]: prev[sector] + 1,
          }))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])



  // Hàm fetch tổng vote từ DB
  const loadVotes = async () => {
    const { data, error } = await supabase.from("votes").select("sector")
    if (error) {
      console.error(error)
    } else {
      const counts = {
        programming: 0,
        media: 0,
        design: 0,
        language: 0,
        business: 0,
      }
      data.forEach((row) => {
        counts[row.sector as keyof typeof counts]++
      })
      setVotes(counts)
    }
  }

  // Hàm bấm vote → insert record vào Supabase
  // const handleVote = async (sector: keyof typeof votes) => {
  //   if (!hasVoted) {
  //     // Cập nhật UI ngay lập tức
  //     setVotes(prev => ({
  //       ...prev,
  //       [sector]: prev[sector] + 1,
  //     }));

  //     setHasVoted(true);

  //     // Gửi lên Supabase
  //     const { error } = await supabase.from("votes").insert([{ sector }]);
  //     if (error) console.error(error);
  //   }
  // };

  // Hàm vote với fingerprint
  const handleVote = async (sector: keyof typeof votes) => {
    if (hasVoted) {
      alert('Bạn đã vote rồi! Mỗi thiết bị chỉ được vote một lần.')
      return
    }

    try {
      const fingerprint = localStorage.getItem('vote_fingerprint') || await generateFingerprint()

      const { error } = await supabase.from("votes").insert([{
        sector,
        fingerprint,
      }])

      if (error) {
        if (error.code === '23505') { // Unique constraint violation
          console.log('User already voted')
          setHasVoted(true)
          return
        }
        throw error
      }

      setHasVoted(true)
      localStorage.setItem('hasVoted', 'true')

    } catch (error) {
      console.error('Vote failed:', error)
      alert('Có lỗi xảy ra khi vote. Vui lòng thử lại.')
    }
  }


  // Kiểm tra xem user đã vote chưa
  const checkVoteStatus = async () => {
    try {
      let fingerprint = localStorage.getItem('vote_fingerprint')

      if (!fingerprint) {
        fingerprint = await generateFingerprint()
        localStorage.setItem('vote_fingerprint', fingerprint)
      }

      // Kiểm tra trong database xem fingerprint này đã vote chưa
      const { data, error } = await supabase
        .from('votes')
        .select('id')
        .eq('fingerprint', fingerprint)
        .maybeSingle()

      if (error) throw error
      setHasVoted(!!data)

    } catch (error) {
      console.error('Error checking vote status:', error)
    }
  }

  const totalVotes = Object.values(votes).reduce((sum, count) => sum + count, 0);

  const getVotePercentage = (sector: string) => {
    return totalVotes === 0 ? 0 : (votes[sector] / totalVotes) * 100;
  };

  const getSectorTitle = (id: string) => {
    return caseStudies.find(study => study.id === id)?.title || '';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header
        className="relative h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-purple-800 to-blue-800"
        style={{
          backgroundImage: 'url("https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1920&h=1080&fit=crop")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundBlendMode: 'multiply'
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-50"></div>
        <div className="relative z-10 text-center text-white px-6 max-w-4xl">
          <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
            Mâu thuẫn Lực lượng sản xuất – Quan hệ sản xuất
          </h1>
          <p className="text-xl md:text-2xl text-blue-200 font-light">
            Người giỏi, tâm huyết… nhưng không thể sống với nghề
          </p>
        </div>
      </header>

      {/* Section 1 - Case Studies */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
              Nghiên cứu tình huống
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Khám phá mâu thuẫn trong 5 lĩnh vực nghề nghiệp phổ biến tại Việt Nam
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-12">
            {caseStudies.map((study) => (
              <div
                key={study.id}
                className={`bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-2 border-2 ${selectedCase === study.id ? 'border-blue-500 ring-4 ring-blue-200' : 'border-gray-200'
                  }`}
                onClick={() => setSelectedCase(selectedCase === study.id ? null : study.id)}
              >
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white mx-auto mb-4">
                    {study.icon}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">{study.title}</h3>
                  <p className="text-sm text-gray-500">Nhấn để xem chi tiết</p>
                </div>
              </div>
            ))}
          </div>

          {selectedCase && (
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-8 shadow-lg animate-fade-in">
              <div className="max-w-4xl mx-auto">
                <h3 className="text-2xl font-bold text-gray-800 mb-8 text-center">
                  Phân tích: {getSectorTitle(selectedCase)}
                </h3>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="bg-white rounded-xl p-6 shadow-md">
                    <div className="flex items-center mb-4">
                      <TrendingUp className="w-6 h-6 text-green-500 mr-3" />
                      <h4 className="text-lg font-semibold text-gray-800">Lực lượng sản xuất</h4>
                    </div>
                    <p className="text-gray-600 leading-relaxed">
                      {caseStudies.find(study => study.id === selectedCase)?.productiveForces}
                    </p>
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-md">
                    <div className="flex items-center mb-4">
                      <Users className="w-6 h-6 text-red-500 mr-3" />
                      <h4 className="text-lg font-semibold text-gray-800">Quan hệ sản xuất</h4>
                    </div>
                    <p className="text-gray-600 leading-relaxed">
                      {caseStudies.find(study => study.id === selectedCase)?.relationsOfProduction}
                    </p>
                  </div>

                  <div className="bg-white rounded-xl p-6 shadow-md">
                    <div className="flex items-center mb-4">
                      <Quote className="w-6 h-6 text-blue-500 mr-3" />
                      <h4 className="text-lg font-semibold text-gray-800">Ví dụ thực tế</h4>
                    </div>
                    <p className="text-gray-600 leading-relaxed">
                      {caseStudies.find(study => study.id === selectedCase)?.example}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section 2 - Theory */}
      <section
        className="relative py-20 bg-gray-800"
        style={{
          backgroundImage: 'url("https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1920&h=1080&fit=crop")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundBlendMode: 'multiply'
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-60"></div>
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">


          <div className="bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg rounded-2xl p-8 md:p-12 border border-white border-opacity-20">
            <Quote className="w-12 h-12 text-blue-300 mx-auto mb-6" />
            <blockquote className="text-xl md:text-2xl text-white font-medium leading-relaxed mb-6 italic">
              "Khi quan hệ sản xuất trở thành xiềng xích kìm hãm lực lượng sản xuất, tất yếu sẽ xuất hiện mâu thuẫn."
            </blockquote>
            <cite className="text-blue-300 text-lg font-semibold">– Karl Marx</cite>
          </div>
        </div>
      </section>

      {/* Section 3 - Survey Interaction */}
      <section
        className="relative py-20 bg-gray-900"
        style={{
          backgroundImage: 'url("https://images.unsplash.com/photo-1552664730-d307ca884978?w=1920&h=1080&fit=crop")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundBlendMode: 'multiply'
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-70"></div>
        <div className="relative z-10 max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              Theo bạn, ngành nào hiện đang bị kìm hãm nhiều nhất?
            </h2>
            <p className="text-lg text-gray-300">
              {hasVoted ? 'Cảm ơn bạn đã tham gia khảo sát!' : 'Hãy chọn một ngành để bỏ phiếu'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-12">
            {caseStudies.map((study) => (
              <button
                key={study.id}
                onClick={() => handleVote(study.id)}
                disabled={hasVoted}
                className={`bg-white bg-opacity-10 backdrop-filter backdrop-blur-sm rounded-xl p-6 text-center transition-all duration-300 border border-white border-opacity-20 ${hasVoted
                  ? 'cursor-not-allowed opacity-70'
                  : 'hover:bg-opacity-20 hover:scale-105 cursor-pointer'
                  }`}
              >
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white mx-auto mb-3">
                  {study.icon}
                </div>
                <span className="text-white font-medium">{study.title}</span>
                {hasVoted && (
                  <div className="mt-2 text-blue-300 text-sm">
                    {votes[study.id]} phiếu
                  </div>
                )}
              </button>
            ))}
          </div>

          {hasVoted && (
            <div className="bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg rounded-2xl p-8 border border-white border-opacity-20">
              <h3 className="text-xl font-semibold text-white mb-6 text-center">
                Kết quả khảo sát ({totalVotes} phiếu)
              </h3>
              <div className="space-y-4">
                {Object.entries(votes).map(([sector, count]) => (
                  <div key={sector}>
                    <div className="flex justify-between text-white mb-2">
                      <span>{getSectorTitle(sector)}</span>
                      <span>{getVotePercentage(sector).toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-purple-500 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${getVotePercentage(sector)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 py-12">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h3 className="text-2xl font-bold text-white mb-4">
            Nhóm 7 – IB1803 - FPT University
          </h3>
          <p className="text-lg text-gray-400 italic leading-relaxed">
            Liệu chúng ta có thể thay đổi quan hệ sản xuất để giải phóng lực lượng sản xuất?
          </p>
        </div>
      </footer>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}

export default App;