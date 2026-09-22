import React, { useState, useEffect } from 'react';
import { Course, College } from '../types';
import { api } from '../api';
import { GraduationCap, Building2, Megaphone, ArrowRight, Tag, Sparkles, Gift, Search, Filter, CheckCircle2 } from 'lucide-react';

interface PublicHomeProps {
  onOpenLogin: () => void;
  onApplyCourseClick: (course: Course) => void;
}

export const PublicHome: React.FC<PublicHomeProps> = ({ onOpenLogin, onApplyCourseClick }) => {
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [collegesList, setCollegesList] = useState<College[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    loadPublicCatalog();
  }, []);

  const loadPublicCatalog = async () => {
    try {
      setLoading(true);
      const [crss, cols] = await Promise.all([
        api.getCourses(),
        api.getColleges(),
      ]);
      setCoursesList(crss);
      setCollegesList(cols);
    } catch (err) {
      console.error('Error loading public catalog:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = coursesList.filter(c => {
    const matchSearch = searchQuery ? (
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.college && c.college.name.toLowerCase().includes(searchQuery.toLowerCase()))
    ) : true;

    const matchDistrict = selectedDistrict ? (
      c.college && c.college.district.toLowerCase() === selectedDistrict.toLowerCase()
    ) : true;

    const matchCategory = selectedCategory ? (
      c.category.toLowerCase() === selectedCategory.toLowerCase()
    ) : true;

    return matchSearch && matchDistrict && matchCategory;
  });

  const districts = ['Kanpur', 'Etawah', 'Agra', 'Lucknow', 'Mainpuri', 'Auraiya', 'Farrukhabad', 'Kannauj'];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section Refocused on Discounts & Savings */}
      <section className="border-b border-slate-800 bg-slate-950 py-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-800/80 text-emerald-400 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" /> Exclusive Student Savings & Creator Rewards Network
            </div>
            
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight mb-6">
              Claim Student Admission Benefits & Unlock Exclusive Brand Perks
            </h1>
            
            <p className="text-base text-slate-300 leading-relaxed mb-8">
              CampusCash connects Class 12 & College students with instant admission fee discounts, verified course benefit passes, and paid creator campaigns from top regional brand partners.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href="#courses-catalog"
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs px-6 py-3 rounded-lg flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
              >
                Explore Discounted Courses <ArrowRight className="w-4 h-4" />
              </a>

              <button
                onClick={onOpenLogin}
                className="bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-semibold text-xs px-6 py-3 rounded-lg transition-all"
              >
                Portal Sign In
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Pillar Student Discount Cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl font-bold text-white tracking-tight">Your Campus Savings & Rewards Pass</h2>
          <p className="text-xs text-slate-400 mt-2">Unlock fee waivers, admission cashbacks, and brand partner creator deals in one place.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between hover:border-slate-700 transition-all">
            <div>
              <div className="w-10 h-10 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center text-emerald-400 mb-4">
                <Tag className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-2">Instant Admission Benefits</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Apply to Pharmacy & Professional programs and receive direct fee waivers credited straight to your student wallet upon enrollment.
              </p>
            </div>
            <button
              onClick={onOpenLogin}
              className="text-xs font-bold text-emerald-400 flex items-center gap-1 hover:text-emerald-300 text-left pt-2 border-t border-slate-800"
            >
              Explore Student Portal <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between hover:border-slate-700 transition-all">
            <div>
              <div className="w-10 h-10 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center text-emerald-400 mb-4">
                <Gift className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-2">Brand Partner Perks</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Access exclusive discounts, combo offers, and savings codes from cafe, lifestyle, food, and gadget partners across your campus.
              </p>
            </div>
            <button
              onClick={onOpenLogin}
              className="text-xs font-bold text-emerald-400 flex items-center gap-1 hover:text-emerald-300 text-left pt-2 border-t border-slate-800"
            >
              Partner Brand Perks <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between hover:border-slate-700 transition-all">
            <div>
              <div className="w-10 h-10 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center text-emerald-400 mb-4">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-white mb-2">Creator Cash Rewards</h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Post Instagram Reels or Shorts for brand campaigns and earn direct cash payouts added to your spendable wallet balance.
              </p>
            </div>
            <button
              onClick={onOpenLogin}
              className="text-xs font-bold text-emerald-400 flex items-center gap-1 hover:text-emerald-300 text-left pt-2 border-t border-slate-800"
            >
              Creator Campaign Hub <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Course Discovery Section */}
      <section id="courses-catalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-extrabold text-white">Course Discovery & Fee Benefits</h2>
              <p className="text-xs text-slate-400 mt-1">Browse accredited Pharmacy & Professional programs with guaranteed student admission benefits.</p>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search course or college name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-white pl-9 pr-3 py-2.5 rounded-lg focus:border-emerald-500 outline-none"
              />
            </div>

            <div>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2.5 outline-none focus:border-emerald-500"
              >
                <option value="">All Institutional Districts</option>
                {districts.map((d) => (
                  <option key={d} value={d}>{d} District</option>
                ))}
              </select>
            </div>

            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-lg p-2.5 outline-none focus:border-emerald-500"
              >
                <option value="">All Categories</option>
                <option value="pharmacy">Pharmacy (D.Pharm / B.Pharm)</option>
                <option value="nursing">Nursing (GNM / ANM)</option>
                <option value="professional">Professional</option>
              </select>
            </div>
          </div>
        </div>

        {/* Course Grid */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading course catalog...</div>
        ) : filteredCourses.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400 text-sm">
            No courses match the selected search or filter criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
              const agreement = course.college?.agreement;
              const benefitAmount = agreement ? agreement.studentBenefitAmount : 6000;

              return (
                <div key={course.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
                          {course.category}
                        </span>
                        <h3 className="text-base font-bold text-white mt-1.5">{course.name}</h3>
                      </div>
                      <span className="text-xs text-slate-400 font-mono">{course.durationMonths} Months</span>
                    </div>

                    <div className="text-xs text-slate-300 mb-3">
                      <p className="font-semibold text-slate-200">{course.college?.name}</p>
                      {/* Contextual location tied strictly to this college entity */}
                      <p className="text-slate-400 mt-0.5">{course.college?.city}, {course.college?.district} District • {course.college?.affiliationBody}</p>
                    </div>

                    {/* Student Benefit Highlight */}
                    <div className="bg-slate-950 border border-emerald-900/60 rounded-lg p-3 mb-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-medium flex items-center gap-1">
                          <Tag className="w-3.5 h-3.5 text-emerald-400" /> Student Fee Waiver Benefit:
                        </span>
                        <span className="text-emerald-400 font-extrabold font-mono text-sm">₹{benefitAmount.toLocaleString('en-IN')}</span>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1">
                        Guaranteed student benefit pass: Credited to wallet upon enrollment confirmation.
                      </p>
                    </div>

                    {course.eligibilityCriteria && (
                      <div className="text-xs text-slate-400 mb-4 bg-slate-950/50 p-2.5 rounded border border-slate-800">
                        <span className="font-semibold text-slate-300">Eligibility: </span>
                        <span>Min {course.eligibilityCriteria.minPercentage}% in {course.eligibilityCriteria.requiredStream}</span>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => onApplyCourseClick(course)}
                    className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-2.5 rounded-lg text-xs font-bold transition-all shadow-md shadow-emerald-500/10"
                  >
                    Apply Now & Claim Benefit
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
